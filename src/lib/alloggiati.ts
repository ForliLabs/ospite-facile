import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

import { prisma } from "@/lib/prisma";

export type FilingStatus = "Da inviare" | "Programmato" | "In corso" | "Inviato" | "Errore";
export type AlloggiatiDocumentType = "passport" | "id_card" | "driving_license";

export type AlloggiatiErrorCode =
  | "SCHEDINA_DUPLICATA"
  | "DATI_OBBLIGATORI_MANCANTI"
  | "FORMATO_DATA_NON_VALIDO"
  | "DOCUMENTO_NON_VALIDO"
  | "DOCUMENTO_SCADUTO"
  | "CERTIFICATO_MANCANTE"
  | "AUTENTICAZIONE_FALLITA"
  | "SERVIZIO_NON_DISPONIBILE"
  | "RICEVUTA_NON_TROVATA"
  | "ERRORE_DI_RETE"
  | "RIFIUTATO_DALLA_QUESTURA"
  | "ERRORE_SCONOSCIUTO";

export interface AlloggiatiGuest {
  surname: string;
  name: string;
  sex: "M" | "F";
  dateOfBirth: string;
  placeOfBirth: string;
  provinceOfBirth: string;
  countryOfBirth: string;
  citizenship: string;
  documentType: AlloggiatiDocumentType;
  documentNumber: string;
  documentIssuedBy: string;
  documentExpiryDate?: string;
  tipoAlloggiato?: string;
  arrivalDate?: string;
  departureDate?: string;
  documentIssuePlace?: string;
}

export type AlloggiatiGuestData = AlloggiatiGuest;

export interface AlloggiatiSubmission {
  id: string;
  bookingId: string;
  propertyId: string;
  guests: AlloggiatiGuest[];
  checkInDate: string;
  status: FilingStatus;
  submittedAt?: string;
  receiptId?: string;
  errorMessage?: string;
  retryCount: number;
  questuraCode?: string;
}

export interface AlloggiatiResponse {
  success: boolean;
  status: "mock" | "accepted" | "pending" | "rejected" | "error";
  receiptId?: string;
  receiptUrl?: string;
  submittedAt?: string;
  errorCode?: AlloggiatiErrorCode;
  errorMessage?: string;
  validationErrors?: string[];
  xmlPayload?: string;
  rawResponse?: string;
}

export interface FilingResult {
  success: boolean;
  receiptId?: string;
  errorMessage?: string;
  submittedAt?: string;
  errorCode?: AlloggiatiErrorCode;
}

export interface AlloggiatiClientConfig {
  apiUrl?: string;
  certificatePath?: string;
  questuraCode?: string;
  testMode?: boolean;
  timeoutMs?: number;
  soapAction?: string;
}

interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

interface CertificateMetadata {
  contentBase64: string;
  fingerprintSha256: string;
}

interface BuildAlloggiatiXmlOptions {
  questuraCode?: string;
  bookingId?: string;
  checkInDate?: string;
}

const DOCUMENT_TYPE_CODES: Record<AlloggiatiDocumentType, string> = {
  passport: "PASSAPORTO",
  id_card: "CARTA_IDENTITA",
  driving_license: "PATENTE",
};

const DOCUMENT_PATTERNS: Record<AlloggiatiDocumentType, RegExp> = {
  passport: /^[A-Z0-9]{6,12}$/i,
  id_card: /^[A-Z0-9]{5,16}$/i,
  driving_license: /^[A-Z0-9]{5,18}$/i,
};

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_TIPO_ALLOGGIATO = "16";

function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function formatAlloggiatiDate(value: string): string {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function escapeXml(value: string | number | undefined): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function normalizeUppercase(value: string | undefined): string {
  return value?.trim().toUpperCase() ?? "";
}

function buildReceiptUrl(apiUrl: string | undefined, receiptId: string): string {
  if (!apiUrl) {
    return `mock://alloggiati/${receiptId}`;
  }

  return `${apiUrl.replace(/\/$/, "")}/receipts/${encodeURIComponent(receiptId)}`;
}

function extractReceiptIdFromValue(value?: string | null): string | undefined {
  if (!value) return undefined;
  const match = value.match(/([A-Z]{2,6}-[A-Z0-9-]+)/i);
  return match?.[1] ?? value;
}

function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function extractXmlValue(xml: string, tagNames: string[]): string | undefined {
  for (const tagName of tagNames) {
    const regex = new RegExp(`<${tagName}>([^<]+)</${tagName}>`, "i");
    const match = xml.match(regex);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return undefined;
}

function mapRemoteError(rawResponse: string, statusCode = 500): {
  code: AlloggiatiErrorCode;
  message: string;
} {
  const normalized = rawResponse.toLowerCase();

  if (statusCode === 401 || statusCode === 403 || normalized.includes("autentic")) {
    return {
      code: "AUTENTICAZIONE_FALLITA",
      message: "Autenticazione verso Alloggiati Web non riuscita.",
    };
  }

  if (normalized.includes("duplicate") || normalized.includes("duplicata")) {
    return {
      code: "SCHEDINA_DUPLICATA",
      message: "La schedina risulta già acquisita dal portale Alloggiati Web.",
    };
  }

  if (normalized.includes("expired") || normalized.includes("scadut")) {
    return {
      code: "DOCUMENTO_SCADUTO",
      message: "Il documento indicato risulta scaduto.",
    };
  }

  if (normalized.includes("document") || normalized.includes("documento")) {
    return {
      code: "DOCUMENTO_NON_VALIDO",
      message: "Il portale ha rifiutato i dati del documento.",
    };
  }

  if (statusCode === 404 || normalized.includes("ricevuta") || normalized.includes("not found")) {
    return {
      code: "RICEVUTA_NON_TROVATA",
      message: "Ricevuta non trovata sul portale Alloggiati Web.",
    };
  }

  if (statusCode >= 500 || normalized.includes("temporaneamente") || normalized.includes("service unavailable")) {
    return {
      code: "SERVIZIO_NON_DISPONIBILE",
      message: "Il servizio Alloggiati Web non è attualmente disponibile.",
    };
  }

  return {
    code: "ERRORE_SCONOSCIUTO",
    message: "Risposta non riconosciuta dal portale Alloggiati Web.",
  };
}

function normalizeSubmissionState(rawStatus: string | undefined): AlloggiatiResponse["status"] {
  const normalized = rawStatus?.toLowerCase() ?? "";

  if (normalized.includes("accepted") || normalized.includes("accett") || normalized.includes("inviato")) {
    return "accepted";
  }

  if (normalized.includes("pending") || normalized.includes("attesa") || normalized.includes("processing")) {
    return "pending";
  }

  if (normalized.includes("rejected") || normalized.includes("rifiut") || normalized.includes("error")) {
    return "rejected";
  }

  return "error";
}

function detectSoapTransport(apiUrl: string): boolean {
  return /soap|wsdl/i.test(apiUrl);
}

/**
 * Costruisce il tracciato XML inviato ad Alloggiati Web.
 * I campi sono mappati 1:1 con la schedina ministeriale per evitare discrepanze
 * tra dati raccolti dall'host e dati trasmessi alla Questura.
 */
export function buildAlloggiatiXml(
  guests: AlloggiatiGuest[],
  options: BuildAlloggiatiXmlOptions = {}
): string {
  const guestNodes = guests
    .map((guest, index) => {
      const province = normalizeUppercase(guest.provinceOfBirth || (guest.countryOfBirth === "IT" ? "EE" : ""));
      const birthCountry = normalizeUppercase(guest.countryOfBirth || guest.citizenship);
      const issuePlace = normalizeUppercase(guest.documentIssuePlace || guest.documentIssuedBy);

      return `    <Schedina progressivo="${index + 1}">
      <TipoAlloggiato>${escapeXml(guest.tipoAlloggiato ?? DEFAULT_TIPO_ALLOGGIATO)}</TipoAlloggiato>
      <Cognome>${escapeXml(normalizeUppercase(guest.surname))}</Cognome>
      <Nome>${escapeXml(normalizeUppercase(guest.name))}</Nome>
      <Sesso>${escapeXml(guest.sex)}</Sesso>
      <DataNascita>${escapeXml(formatAlloggiatiDate(guest.dateOfBirth))}</DataNascita>
      <LuogoNascita>${escapeXml(normalizeUppercase(guest.placeOfBirth))}</LuogoNascita>
      <Provincia>${escapeXml(province)}</Provincia>
      <StatoNascita>${escapeXml(birthCountry)}</StatoNascita>
      <Cittadinanza>${escapeXml(normalizeUppercase(guest.citizenship))}</Cittadinanza>
      <TipoDocumento>${escapeXml(DOCUMENT_TYPE_CODES[guest.documentType])}</TipoDocumento>
      <NumeroDocumento>${escapeXml(normalizeUppercase(guest.documentNumber))}</NumeroDocumento>
      <LuogoRilascio>${escapeXml(issuePlace)}</LuogoRilascio>
    </Schedina>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<AlloggiatiWeb>
  <Intestazione>
    <CodiceQuestura>${escapeXml(options.questuraCode ?? "")}</CodiceQuestura>
    <BookingId>${escapeXml(options.bookingId ?? "")}</BookingId>
    <DataArrivo>${escapeXml(options.checkInDate ? formatAlloggiatiDate(options.checkInDate) : "")}</DataArrivo>
    <DataInvio>${escapeXml(new Date().toISOString())}</DataInvio>
  </Intestazione>
  <Schedine>
${guestNodes}
  </Schedine>
</AlloggiatiWeb>`;
}

function buildSoapEnvelope(xmlPayload: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <InviaSchedine xmlns="urn:alloggiati:web">
      <payload><![CDATA[${xmlPayload}]]></payload>
    </InviaSchedine>
  </soap:Body>
</soap:Envelope>`;
}

function normalizeGuest(guest: AlloggiatiGuest): AlloggiatiGuest {
  return {
    ...guest,
    surname: normalizeUppercase(guest.surname),
    name: normalizeUppercase(guest.name),
    placeOfBirth: normalizeUppercase(guest.placeOfBirth),
    provinceOfBirth: normalizeUppercase(guest.provinceOfBirth),
    countryOfBirth: normalizeUppercase(guest.countryOfBirth),
    citizenship: normalizeUppercase(guest.citizenship),
    documentNumber: normalizeUppercase(guest.documentNumber),
    documentIssuedBy: normalizeUppercase(guest.documentIssuedBy),
    documentIssuePlace: normalizeUppercase(guest.documentIssuePlace || guest.documentIssuedBy),
  };
}

export function getAlloggiatiConfigFromEnv(): AlloggiatiClientConfig {
  return {
    apiUrl: process.env.ALLOGGIATI_API_URL,
    certificatePath: process.env.ALLOGGIATI_CERTIFICATE_PATH,
    questuraCode: process.env.ALLOGGIATI_QUESTURA_CODE,
    testMode: process.env.ALLOGGIATI_TEST_MODE === "true",
  };
}

export class AlloggiatiClient {
  private readonly config: Required<Pick<AlloggiatiClientConfig, "timeoutMs">> & AlloggiatiClientConfig;

  constructor(config: AlloggiatiClientConfig) {
    const missingRequiredConfig = !config.apiUrl || !config.certificatePath || !config.questuraCode;
    const explicitTestMode = config.testMode === true;

    if (process.env.NODE_ENV === "production" && missingRequiredConfig && !explicitTestMode) {
      throw new Error("Configurazione Alloggiati Web incompleta in produzione. Imposta le credenziali reali o abilita esplicitamente ALLOGGIATI_TEST_MODE.");
    }

    this.config = {
      timeoutMs: config.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      ...config,
      testMode: explicitTestMode || (missingRequiredConfig && process.env.NODE_ENV !== "production"),
    };
  }

  validateGuestData(data: AlloggiatiGuest | AlloggiatiGuest[]): ValidationResult {
    const guests = Array.isArray(data) ? data : [data];
    const errors: string[] = [];
    const warnings: string[] = [];

    guests.forEach((guest, index) => {
      const prefix = `Ospite ${index + 1}`;
      const normalizedGuest = normalizeGuest(guest);

      if (!normalizedGuest.surname) errors.push(`${prefix}: cognome obbligatorio`);
      if (!normalizedGuest.name) errors.push(`${prefix}: nome obbligatorio`);
      if (!normalizedGuest.placeOfBirth) errors.push(`${prefix}: luogo di nascita obbligatorio`);
      if (!normalizedGuest.citizenship) errors.push(`${prefix}: cittadinanza obbligatoria`);
      if (!normalizedGuest.documentIssuedBy && !normalizedGuest.documentIssuePlace) {
        errors.push(`${prefix}: luogo di rilascio del documento obbligatorio`);
      }

      if (!isValidIsoDate(normalizedGuest.dateOfBirth)) {
        errors.push(`${prefix}: data di nascita non valida (atteso YYYY-MM-DD)`);
      }

      if (normalizedGuest.documentExpiryDate && !isValidIsoDate(normalizedGuest.documentExpiryDate)) {
        errors.push(`${prefix}: data scadenza documento non valida (atteso YYYY-MM-DD)`);
      }

      if (isValidIsoDate(normalizedGuest.documentExpiryDate)) {
        const expiryDate = new Date(`${normalizedGuest.documentExpiryDate}T00:00:00Z`);
        if (expiryDate < new Date()) {
          errors.push(`${prefix}: documento scaduto`);
        }
      }

      if (!DOCUMENT_PATTERNS[normalizedGuest.documentType].test(normalizedGuest.documentNumber)) {
        errors.push(`${prefix}: formato numero documento non valido`);
      }

      if (!/^[A-Z]{2}$/.test(normalizedGuest.provinceOfBirth) && normalizedGuest.countryOfBirth === "IT") {
        warnings.push(`${prefix}: provincia di nascita non standard, verifica il codice provincia`);
      }
    });

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  async submitGuestData(filing: AlloggiatiSubmission): Promise<AlloggiatiResponse> {
    const guests = filing.guests.map(normalizeGuest);
    const validation = this.validateGuestData(guests);

    const existing = await prisma.alloggiatiFilng.findUnique({ where: { bookingId: filing.bookingId } });
    if (existing?.status === "Inviato" && existing.receiptUrl) {
      return this.persistSubmissionError(filing.bookingId, existing.retryCount, {
        success: false,
        status: "error",
        errorCode: "SCHEDINA_DUPLICATA",
        errorMessage: "La prenotazione risulta già inviata ad Alloggiati Web.",
        receiptId: extractReceiptIdFromValue(existing.receiptUrl),
      });
    }

    if (!validation.valid) {
      return this.persistSubmissionError(filing.bookingId, existing?.retryCount ?? 0, {
        success: false,
        status: "error",
        errorCode: validation.errors.some((error) => error.includes("documento scaduto"))
          ? "DOCUMENTO_SCADUTO"
          : validation.errors.some((error) => error.includes("documento"))
            ? "DOCUMENTO_NON_VALIDO"
            : validation.errors.some((error) => error.includes("data"))
              ? "FORMATO_DATA_NON_VALIDO"
              : "DATI_OBBLIGATORI_MANCANTI",
        errorMessage: validation.errors.join("; "),
        validationErrors: validation.errors,
      });
    }

    const xmlPayload = buildAlloggiatiXml(guests, {
      questuraCode: filing.questuraCode ?? this.config.questuraCode,
      bookingId: filing.bookingId,
      checkInDate: filing.checkInDate,
    });

    // Nota compliance: prima dell'invio persistiamo lo stato "In corso" e il payload normalizzato.
    // In questo modo ogni ritrasmissione lascia una traccia auditabile anche se il portale remoto non risponde.
    await prisma.alloggiatiFilng.upsert({
      where: { bookingId: filing.bookingId },
      update: {
        status: "In corso",
        guestData: JSON.stringify(guests),
        errorMsg: null,
        retryCount: (existing?.retryCount ?? 0) + 1,
      },
      create: {
        bookingId: filing.bookingId,
        status: "In corso",
        guestData: JSON.stringify(guests),
        retryCount: filing.retryCount + 1,
      },
    });

    if (this.config.testMode) {
      return this.simulateSubmission(filing, xmlPayload);
    }

    try {
      const certificate = await this.loadCertificateMetadata();
      const useSoap = detectSoapTransport(this.config.apiUrl!);
      const requestBody = useSoap ? buildSoapEnvelope(xmlPayload) : xmlPayload;
      const response = await this.performFetch(this.config.apiUrl!, {
        method: "POST",
        headers: {
          "content-type": useSoap ? "text/xml; charset=utf-8" : "application/xml; charset=utf-8",
          accept: "application/xml, application/json, text/plain",
          ...(useSoap && this.config.soapAction ? { SOAPAction: this.config.soapAction } : {}),
          ...this.buildCertificateHeaders(certificate),
        },
        body: requestBody,
      });
      const rawResponse = await response.text();

      if (!response.ok) {
        const remoteError = mapRemoteError(rawResponse, response.status);
        return this.persistSubmissionError(filing.bookingId, (existing?.retryCount ?? 0) + 1, {
          success: false,
          status: "error",
          xmlPayload,
          rawResponse,
          errorCode: remoteError.code,
          errorMessage: remoteError.message,
        });
      }

      const receiptId =
        extractReceiptIdFromValue(extractXmlValue(rawResponse, ["Ricevuta", "ReceiptId", "Protocollo"])) ??
        `RIC-${randomUUID().slice(0, 12).toUpperCase()}`;
      const remoteStatus = normalizeSubmissionState(
        extractXmlValue(rawResponse, ["Esito", "Stato", "Status"])
      );

      if (remoteStatus === "rejected") {
        const remoteError = mapRemoteError(rawResponse, response.status);
        return this.persistSubmissionError(filing.bookingId, (existing?.retryCount ?? 0) + 1, {
          success: false,
          status: "rejected",
          receiptId,
          xmlPayload,
          rawResponse,
          errorCode: remoteError.code,
          errorMessage: remoteError.message,
        });
      }

      const submittedAt = new Date().toISOString();
      const result: AlloggiatiResponse = {
        success: true,
        status: remoteStatus === "pending" ? "pending" : "accepted",
        receiptId,
        receiptUrl: buildReceiptUrl(this.config.apiUrl, receiptId),
        submittedAt,
        xmlPayload,
        rawResponse,
      };

      await prisma.alloggiatiFilng.update({
        where: { bookingId: filing.bookingId },
        data: {
          status: result.status === "pending" ? "In corso" : "Inviato",
          filedAt: new Date(submittedAt),
          receiptUrl: result.receiptUrl,
          errorMsg: null,
          guestData: JSON.stringify(guests),
        },
      });

      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Errore di rete";
      const errorCode: AlloggiatiErrorCode = message.includes("certificato")
        ? "CERTIFICATO_MANCANTE"
        : "ERRORE_DI_RETE";

      return this.persistSubmissionError(filing.bookingId, (existing?.retryCount ?? 0) + 1, {
        success: false,
        status: "error",
        xmlPayload,
        errorCode,
        errorMessage: message,
      });
    }
  }

  async checkFilingStatus(receiptId: string): Promise<AlloggiatiResponse> {
    const localFiling = await prisma.alloggiatiFilng.findFirst({
      where: { receiptUrl: { contains: receiptId } },
    });

    if (this.config.testMode) {
      await delay(300);
      const accepted = !receiptId.toLowerCase().includes("rej");
      const mockResponse: AlloggiatiResponse = {
        success: accepted,
        status: accepted ? "accepted" : "rejected",
        receiptId,
        receiptUrl: buildReceiptUrl(this.config.apiUrl, receiptId),
        submittedAt: localFiling?.filedAt?.toISOString() ?? new Date().toISOString(),
        errorCode: accepted ? undefined : "RIFIUTATO_DALLA_QUESTURA",
        errorMessage: accepted ? undefined : "La Questura ha rifiutato la schedina in modalità test.",
        rawResponse: JSON.stringify({ mode: "mock", accepted }),
      };

      await this.syncLocalStatusFromRemote(receiptId, mockResponse);
      return mockResponse;
    }

    if (!this.config.apiUrl) {
      return {
        success: false,
        status: "error",
        receiptId,
        errorCode: "SERVIZIO_NON_DISPONIBILE",
        errorMessage: "Endpoint Alloggiati non configurato.",
      };
    }

    try {
      const certificate = await this.loadCertificateMetadata();
      const useSoap = detectSoapTransport(this.config.apiUrl);
      const endpoint = `${this.config.apiUrl.replace(/\/$/, "")}/status/${encodeURIComponent(receiptId)}`;
      const requestBody = useSoap
        ? `<?xml version="1.0" encoding="UTF-8"?><soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><StatoRicevuta xmlns="urn:alloggiati:web"><receiptId>${escapeXml(receiptId)}</receiptId></StatoRicevuta></soap:Body></soap:Envelope>`
        : undefined;
      const response = await this.performFetch(useSoap ? this.config.apiUrl : endpoint, {
        method: useSoap ? "POST" : "GET",
        headers: {
          accept: "application/xml, application/json, text/plain",
          ...(useSoap ? { "content-type": "text/xml; charset=utf-8" } : {}),
          ...this.buildCertificateHeaders(certificate),
        },
        body: requestBody,
      });
      const rawResponse = await response.text();

      if (!response.ok) {
        const remoteError = mapRemoteError(rawResponse, response.status);
        return {
          success: false,
          status: "error",
          receiptId,
          rawResponse,
          errorCode: remoteError.code,
          errorMessage: remoteError.message,
        };
      }

      const remoteStatus = normalizeSubmissionState(
        extractXmlValue(rawResponse, ["Esito", "Stato", "Status"])
      );
      const result: AlloggiatiResponse = {
        success: remoteStatus !== "rejected" && remoteStatus !== "error",
        status: remoteStatus,
        receiptId,
        receiptUrl: buildReceiptUrl(this.config.apiUrl, receiptId),
        submittedAt: localFiling?.filedAt?.toISOString(),
        rawResponse,
        errorCode: remoteStatus === "rejected" ? "RIFIUTATO_DALLA_QUESTURA" : undefined,
        errorMessage:
          remoteStatus === "rejected"
            ? extractXmlValue(rawResponse, ["Messaggio", "Descrizione", "ErrorMessage"]) ??
              "La Questura ha rifiutato la schedina."
            : undefined,
      };

      await this.syncLocalStatusFromRemote(receiptId, result);
      return result;
    } catch (error) {
      return {
        success: false,
        status: "error",
        receiptId,
        errorCode: "ERRORE_DI_RETE",
        errorMessage: error instanceof Error ? error.message : "Errore di rete verso Alloggiati Web.",
      };
    }
  }

  async getSubmissionHistory(dateFrom: string, dateTo: string): Promise<AlloggiatiSubmission[]> {
    if (!isValidIsoDate(dateFrom) || !isValidIsoDate(dateTo)) {
      return [];
    }

    if (this.config.testMode) {
      const localFilings = await prisma.alloggiatiFilng.findMany({
        where: {
          createdAt: {
            gte: new Date(`${dateFrom}T00:00:00.000Z`),
            lte: new Date(`${dateTo}T23:59:59.999Z`),
          },
        },
        include: {
          booking: true,
        },
        orderBy: { createdAt: "desc" },
      });

      return localFilings.map((filing) => ({
        id: filing.id,
        bookingId: filing.bookingId,
        propertyId: filing.booking.propertyId,
        guests: safeJsonParse<AlloggiatiGuest[]>(filing.guestData, []),
        checkInDate: filing.booking.startDate,
        status: filing.status as FilingStatus,
        submittedAt: filing.filedAt?.toISOString(),
        receiptId: extractReceiptIdFromValue(filing.receiptUrl),
        errorMessage: filing.errorMsg ?? undefined,
        retryCount: filing.retryCount,
      }));
    }

    try {
      const certificate = await this.loadCertificateMetadata();
      const endpoint = `${this.config.apiUrl!.replace(/\/$/, "")}/history?dateFrom=${encodeURIComponent(dateFrom)}&dateTo=${encodeURIComponent(dateTo)}`;
      const response = await this.performFetch(endpoint, {
        method: "GET",
        headers: {
          accept: "application/json, application/xml, text/plain",
          ...this.buildCertificateHeaders(certificate),
        },
      });
      const rawResponse = await response.text();

      if (!response.ok) {
        return [];
      }

      const jsonPayload = safeJsonParse<Array<Record<string, unknown>>>(rawResponse, []);
      if (jsonPayload.length > 0) {
        return jsonPayload.map((item, index) => ({
          id: String(item.id ?? `history-${index}`),
          bookingId: String(item.bookingId ?? ""),
          propertyId: String(item.propertyId ?? ""),
          guests: Array.isArray(item.guests) ? (item.guests as AlloggiatiGuest[]) : [],
          checkInDate: String(item.checkInDate ?? dateFrom),
          status: (item.status as FilingStatus) ?? "Inviato",
          submittedAt: typeof item.submittedAt === "string" ? item.submittedAt : undefined,
          receiptId: typeof item.receiptId === "string" ? item.receiptId : undefined,
          errorMessage: typeof item.errorMessage === "string" ? item.errorMessage : undefined,
          retryCount: Number(item.retryCount ?? 0),
        }));
      }

      const entries = rawResponse.match(/<Submission>[\s\S]*?<\/Submission>/gi) ?? [];
      return entries.map((entry, index) => ({
        id: extractXmlValue(entry, ["Id"]) ?? `history-${index}`,
        bookingId: extractXmlValue(entry, ["BookingId"]) ?? "",
        propertyId: extractXmlValue(entry, ["PropertyId"]) ?? "",
        guests: [],
        checkInDate: extractXmlValue(entry, ["CheckInDate"]) ?? dateFrom,
        status: (extractXmlValue(entry, ["Status"]) as FilingStatus) ?? "Inviato",
        submittedAt: extractXmlValue(entry, ["SubmittedAt"]),
        receiptId: extractXmlValue(entry, ["ReceiptId"]),
        errorMessage: extractXmlValue(entry, ["ErrorMessage"]),
        retryCount: Number(extractXmlValue(entry, ["RetryCount"]) ?? 0),
      }));
    } catch {
      return [];
    }
  }

  private async simulateSubmission(
    filing: AlloggiatiSubmission,
    xmlPayload: string
  ): Promise<AlloggiatiResponse> {
    await delay(900 + Math.floor(Math.random() * 800));

    const receiptId = `RIC-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${randomUUID()
      .slice(0, 8)
      .toUpperCase()}`;
    const submittedAt = new Date().toISOString();
    const result: AlloggiatiResponse = {
      success: true,
      status: "mock",
      receiptId,
      receiptUrl: buildReceiptUrl(this.config.apiUrl, receiptId),
      submittedAt,
      xmlPayload,
      rawResponse: JSON.stringify({
        mode: "mock",
        questuraCode: filing.questuraCode ?? this.config.questuraCode,
        receiptId,
      }),
    };

    await prisma.alloggiatiFilng.update({
      where: { bookingId: filing.bookingId },
      data: {
        status: "Inviato",
        filedAt: new Date(submittedAt),
        receiptUrl: result.receiptUrl,
        errorMsg: null,
      },
    });

    return result;
  }

  private async loadCertificateMetadata(): Promise<CertificateMetadata> {
    if (!this.config.certificatePath) {
      throw new Error("Percorso certificato non configurato per Alloggiati Web.");
    }

    try {
      const fileBuffer = await readFile(this.config.certificatePath);
      return {
        contentBase64: fileBuffer.toString("base64"),
        fingerprintSha256: createHash("sha256").update(fileBuffer).digest("hex"),
      };
    } catch {
      throw new Error("Impossibile leggere il certificato client Alloggiati Web.");
    }
  }

  private buildCertificateHeaders(certificate: CertificateMetadata): HeadersInit {
    // Nota compliance: molte integrazioni regionali espongono un reverse proxy che valida il certificato
    // client e accetta l'impronta nei metadati HTTP. Questo consente di usare fetch puro senza SDK esterni.
    return {
      "x-client-certificate": certificate.contentBase64,
      "x-client-certificate-sha256": certificate.fingerprintSha256,
      "x-questura-code": this.config.questuraCode ?? "",
    };
  }

  private async performFetch(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      return await fetch(url, {
        ...init,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  private async persistSubmissionError(
    bookingId: string,
    retryCount: number,
    response: AlloggiatiResponse
  ): Promise<AlloggiatiResponse> {
    await prisma.alloggiatiFilng.upsert({
      where: { bookingId },
      update: {
        status: "Errore",
        errorMsg: response.errorMessage ?? null,
        retryCount,
      },
      create: {
        bookingId,
        status: "Errore",
        errorMsg: response.errorMessage,
        retryCount,
      },
    });

    return response;
  }

  private async syncLocalStatusFromRemote(
    receiptId: string,
    response: AlloggiatiResponse
  ): Promise<void> {
    const filing = await prisma.alloggiatiFilng.findFirst({
      where: { receiptUrl: { contains: receiptId } },
    });

    if (!filing) {
      return;
    }

    await prisma.alloggiatiFilng.update({
      where: { id: filing.id },
      data: {
        status:
          response.status === "accepted" || response.status === "mock"
            ? "Inviato"
            : response.status === "pending"
              ? "In corso"
              : "Errore",
        errorMsg: response.errorMessage ?? null,
      },
    });
  }
}

export function validateGuestData(guest: AlloggiatiGuestData): string[] {
  return new AlloggiatiClient(getAlloggiatiConfigFromEnv()).validateGuestData(guest).errors;
}

export function prepareSubmission(
  bookingId: string,
  propertyId: string,
  guests: AlloggiatiGuestData[],
  checkInDate: string
): AlloggiatiSubmission {
  return {
    id: `allog-${Date.now()}`,
    bookingId,
    propertyId,
    guests: guests.map(normalizeGuest),
    checkInDate,
    status: "Programmato",
    retryCount: 0,
  };
}

export async function submitToAlloggiatiWeb(
  submission: AlloggiatiSubmission
): Promise<FilingResult> {
  const response = await new AlloggiatiClient(getAlloggiatiConfigFromEnv()).submitGuestData(submission);

  return {
    success: response.success,
    receiptId: response.receiptId,
    errorMessage: response.errorMessage,
    submittedAt: response.submittedAt,
    errorCode: response.errorCode,
  };
}

export function getFilingDeadline(checkInDate: string): Date {
  const deadline = new Date(`${checkInDate}T00:00:00`);
  deadline.setHours(deadline.getHours() + 24);
  return deadline;
}

export function isFilingOverdue(checkInDate: string, status: FilingStatus): boolean {
  if (status === "Inviato") return false;
  return new Date() > getFilingDeadline(checkInDate);
}

export function getFilingStatusColor(status: FilingStatus): string {
  const colors: Record<FilingStatus, string> = {
    "Da inviare": "bg-amber-50 text-amber-700",
    Programmato: "bg-blue-50 text-blue-700",
    "In corso": "bg-indigo-50 text-indigo-700",
    Inviato: "bg-emerald-50 text-emerald-700",
    Errore: "bg-rose-50 text-rose-700",
  };
  return colors[status];
}

export function extractFromOCR(ocrText: string): Partial<AlloggiatiGuestData> {
  const lines = ocrText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return {
    surname: lines[0] ? normalizeUppercase(lines[0]) : "",
    name: lines[1] ? normalizeUppercase(lines[1]) : "",
    documentNumber: normalizeUppercase(lines.find((line) => /[A-Z0-9]{5,}/i.test(line)) ?? ""),
  };
}
