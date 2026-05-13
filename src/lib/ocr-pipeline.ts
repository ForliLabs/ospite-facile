// Feature 5 (Iter 4): Real Document OCR Pipeline
// MRZ parsing, field extraction, Tesseract.js integration, Google Vision fallback

import { logger } from "@/lib/observability";
import type { OcrExtractedData, DocumentType } from "@/lib/document-ocr";

// ─── MRZ (Machine Readable Zone) Parser ───
// Passports and newer ID cards have a standardized MRZ format

interface MrzData {
  documentType: DocumentType;
  issuingCountry: string;
  lastName: string;
  firstName: string;
  documentNumber: string;
  nationality: string;
  dateOfBirth: string;
  sex: "M" | "F" | "";
  expiryDate: string;
  confidence: number;
}

const MRZ_LINE_PATTERN = /^[A-Z0-9<]{30,44}$/;

export function detectMrzLines(text: string): string[] {
  const lines = text.split("\n").map((l) => l.trim().replace(/\s/g, ""));
  return lines.filter((l) => MRZ_LINE_PATTERN.test(l) && l.length >= 30);
}

export function parseMrz(lines: string[]): MrzData | null {
  if (lines.length < 2) return null;

  try {
    // TD3 format (passports): 2 lines of 44 chars
    if (lines[0].length === 44 && lines[1].length === 44) {
      return parseTd3(lines[0], lines[1]);
    }

    // TD1 format (ID cards): 3 lines of 30 chars
    if (lines.length >= 3 && lines[0].length === 30) {
      return parseTd1(lines[0], lines[1], lines[2]);
    }

    // TD2 format: 2 lines of 36 chars
    if (lines[0].length === 36 && lines[1].length === 36) {
      return parseTd2(lines[0], lines[1]);
    }

    return null;
  } catch (e) {
    logger.warn("mrz.parse.failed", { error: e instanceof Error ? e.message : String(e) });
    return null;
  }
}

function parseTd3(line1: string, line2: string): MrzData {
  const docType = line1[0] === "P" ? "passport" : "id_card";
  const issuingCountry = cleanMrz(line1.slice(2, 5));
  const namesSection = line1.slice(5);
  const [lastName, firstName] = splitMrzNames(namesSection);

  const documentNumber = cleanMrz(line2.slice(0, 9));
  const nationality = cleanMrz(line2.slice(10, 13));
  const dateOfBirth = parseMrzDate(line2.slice(13, 19));
  const sex = line2[20] === "M" ? "M" : line2[20] === "F" ? "F" : "";
  const expiryDate = parseMrzDate(line2.slice(21, 27));

  return {
    documentType: docType as DocumentType,
    issuingCountry,
    lastName,
    firstName,
    documentNumber,
    nationality,
    dateOfBirth,
    sex: sex as "M" | "F" | "",
    expiryDate,
    confidence: 0.9,
  };
}

function parseTd1(line1: string, line2: string, line3: string): MrzData {
  const issuingCountry = cleanMrz(line1.slice(2, 5));
  const documentNumber = cleanMrz(line1.slice(5, 14));

  const dateOfBirth = parseMrzDate(line2.slice(0, 6));
  const sex = line2[7] === "M" ? "M" : line2[7] === "F" ? "F" : "";
  const expiryDate = parseMrzDate(line2.slice(8, 14));
  const nationality = cleanMrz(line2.slice(15, 18));

  const namesSection = line3;
  const [lastName, firstName] = splitMrzNames(namesSection);

  return {
    documentType: "id_card",
    issuingCountry,
    lastName,
    firstName,
    documentNumber,
    nationality,
    dateOfBirth,
    sex: sex as "M" | "F" | "",
    expiryDate,
    confidence: 0.85,
  };
}

function parseTd2(line1: string, line2: string): MrzData {
  const issuingCountry = cleanMrz(line1.slice(2, 5));
  const namesSection = line1.slice(5);
  const [lastName, firstName] = splitMrzNames(namesSection);

  const documentNumber = cleanMrz(line2.slice(0, 9));
  const nationality = cleanMrz(line2.slice(10, 13));
  const dateOfBirth = parseMrzDate(line2.slice(13, 19));
  const sex = line2[20] === "M" ? "M" : line2[20] === "F" ? "F" : "";
  const expiryDate = parseMrzDate(line2.slice(21, 27));

  return {
    documentType: "id_card",
    issuingCountry,
    lastName,
    firstName,
    documentNumber,
    nationality,
    dateOfBirth,
    sex: sex as "M" | "F" | "",
    expiryDate,
    confidence: 0.87,
  };
}

function cleanMrz(str: string): string {
  return str.replace(/</g, " ").trim();
}

function splitMrzNames(section: string): [string, string] {
  const parts = section.split("<<");
  const lastName = cleanMrz(parts[0] ?? "");
  const firstName = cleanMrz(parts[1] ?? "");
  return [lastName, firstName];
}

function parseMrzDate(dateStr: string): string {
  if (dateStr.length !== 6) return "";
  const yy = parseInt(dateStr.slice(0, 2), 10);
  const mm = dateStr.slice(2, 4);
  const dd = dateStr.slice(4, 6);
  // Assume dates with yy > 30 are 1900s, otherwise 2000s
  const year = yy > 30 ? 1900 + yy : 2000 + yy;
  return `${year}-${mm}-${dd}`;
}

// ─── Italian Document Field Extraction (non-MRZ) ───

interface RegexExtraction {
  pattern: RegExp;
  field: string;
}

const ITALIAN_ID_PATTERNS: RegexExtraction[] = [
  { pattern: /COGNOME\s*[:/]?\s*([A-Z\s'-]+)/i, field: "lastName" },
  { pattern: /NOME\s*[:/]?\s*([A-Z\s'-]+)/i, field: "firstName" },
  { pattern: /NATO\s*(?:A|IL)\s*[:/]?\s*(.+)/i, field: "placeOfBirth" },
  { pattern: /DATA\s*(?:DI\s*)?NASCITA\s*[:/]?\s*(\d{2}[./]\d{2}[./]\d{4})/i, field: "dateOfBirth" },
  { pattern: /CARTA\s*(?:D['']IDENTITÀ|DI\s*IDENTITA)\s*(?:N\.?\s*)?([A-Z0-9]+)/i, field: "documentNumber" },
  { pattern: /CODICE\s*FISCALE\s*[:/]?\s*([A-Z0-9]{16})/i, field: "codiceFiscale" },
  { pattern: /RILASCIATA?\s*(?:DA|DAL)\s*[:/]?\s*(.+)/i, field: "issuedBy" },
  { pattern: /SCADENZA\s*[:/]?\s*(\d{2}[./]\d{2}[./]\d{4})/i, field: "expiryDate" },
  { pattern: /SESSO\s*[:/]?\s*([MF])/i, field: "sex" },
  { pattern: /CITTADINANZA\s*[:/]?\s*([A-Z\s]+)/i, field: "nationality" },
];

export function extractItalianIdFields(rawText: string): Partial<OcrExtractedData> {
  const result: Record<string, string> = {};
  const confidences: Record<string, number> = {};

  for (const { pattern, field } of ITALIAN_ID_PATTERNS) {
    const match = rawText.match(pattern);
    if (match?.[1]) {
      result[field] = match[1].trim();
      confidences[field] = 0.7; // regex-based extraction has moderate confidence
    }
  }

  return {
    documentType: "id_card",
    lastName: result.lastName ?? "",
    firstName: result.firstName ?? "",
    dateOfBirth: normalizeItalianDate(result.dateOfBirth ?? ""),
    placeOfBirth: result.placeOfBirth ?? "",
    nationality: result.nationality ?? "ITALIANA",
    documentNumber: result.documentNumber ?? "",
    issuedBy: result.issuedBy ?? "",
    expiryDate: normalizeItalianDate(result.expiryDate ?? ""),
    sex: (result.sex as "M" | "F") ?? "",
    fieldConfidences: confidences,
    rawText,
  };
}

function normalizeItalianDate(date: string): string {
  // Convert DD/MM/YYYY or DD.MM.YYYY to YYYY-MM-DD
  const match = date.match(/(\d{2})[./](\d{2})[./](\d{4})/);
  if (match) return `${match[3]}-${match[2]}-${match[1]}`;
  return date;
}

// ─── OCR Engine Abstraction ───

export interface OcrEngine {
  name: string;
  processImage(imageData: ArrayBuffer, language?: string): Promise<{ text: string; confidence: number }>;
}

type OptionalTesseractModule = {
  createWorker: (language: string) => Promise<{
    recognize: (input: Buffer) => Promise<{ data: { text: string; confidence: number } }>;
    terminate: () => Promise<void>;
  }>;
};

async function loadOptionalTesseract() {
  // eslint-disable-next-line no-new-func
  const dynamicImporter = new Function("specifier", "return import(specifier);") as (
    specifier: string
  ) => Promise<OptionalTesseractModule>;

  return dynamicImporter("tesseract.js").catch(() => null);
}

// Tesseract.js engine (client-side capable, server-side via Node)
export class TesseractEngine implements OcrEngine {
  name = "tesseract";

  async processImage(imageData: ArrayBuffer, language = "ita+eng"): Promise<{ text: string; confidence: number }> {
    try {
      const Tesseract = await loadOptionalTesseract();

      if (!Tesseract) {
        logger.warn("tesseract.not.available", { message: "tesseract.js not installed — using mock OCR" });
        return this.mockOcr(imageData);
      }

      const worker = await Tesseract.createWorker(language);
      const { data } = await worker.recognize(Buffer.from(imageData));
      await worker.terminate();

      return {
        text: data.text,
        confidence: data.confidence / 100,
      };
    } catch (error) {
      logger.error("tesseract.process.error", { error: error instanceof Error ? error.message : String(error) });
      return this.mockOcr(imageData);
    }
  }

  private mockOcr(_imageData: ArrayBuffer): { text: string; confidence: number } {
    return {
      text: "MOCK OCR OUTPUT — Tesseract.js not available in this environment",
      confidence: 0,
    };
  }
}

// Google Cloud Vision engine (higher accuracy, requires API key)
export class GoogleVisionEngine implements OcrEngine {
  name = "google_vision";
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey ?? process.env.GOOGLE_VISION_API_KEY ?? "";
  }

  async processImage(imageData: ArrayBuffer): Promise<{ text: string; confidence: number }> {
    if (!this.apiKey) {
      logger.warn("google.vision.no.key", { message: "No API key — falling back" });
      return { text: "", confidence: 0 };
    }

    try {
      const base64Image = Buffer.from(imageData).toString("base64");

      const response = await fetch(
        `https://vision.googleapis.com/v1/images:annotate?key=${this.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requests: [
              {
                image: { content: base64Image },
                features: [{ type: "TEXT_DETECTION", maxResults: 1 }],
              },
            ],
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Vision API error: ${response.status}`);
      }

      const data = await response.json();
      const annotation = data.responses?.[0]?.fullTextAnnotation;

      return {
        text: annotation?.text ?? "",
        confidence: annotation ? 0.95 : 0,
      };
    } catch (error) {
      logger.error("google.vision.error", { error: error instanceof Error ? error.message : String(error) });
      return { text: "", confidence: 0 };
    }
  }
}

// ─── OCR Pipeline ───

export async function processDocument(
  imageData: ArrayBuffer,
  options?: { preferredEngine?: string; language?: string }
): Promise<OcrExtractedData> {
  const engines: OcrEngine[] = [];

  const preferred = options?.preferredEngine ?? process.env.OCR_PROVIDER ?? "tesseract";
  if (preferred === "google_vision") {
    engines.push(new GoogleVisionEngine(), new TesseractEngine());
  } else {
    engines.push(new TesseractEngine(), new GoogleVisionEngine());
  }

  let bestResult: { text: string; confidence: number } = { text: "", confidence: 0 };

  for (const engine of engines) {
    const result = await engine.processImage(imageData, options?.language);
    if (result.confidence > bestResult.confidence) {
      bestResult = result;
    }
    if (result.confidence >= 0.8) break; // Good enough, skip fallback
  }

  const rawText = bestResult.text;

  // Try MRZ first (most reliable)
  const mrzLines = detectMrzLines(rawText);
  if (mrzLines.length >= 2) {
    const mrzData = parseMrz(mrzLines);
    if (mrzData) {
      return {
        documentType: mrzData.documentType,
        firstName: mrzData.firstName,
        lastName: mrzData.lastName,
        dateOfBirth: mrzData.dateOfBirth,
        placeOfBirth: "",
        nationality: mrzData.nationality,
        documentNumber: mrzData.documentNumber,
        issuedBy: mrzData.issuingCountry,
        issueDate: "",
        expiryDate: mrzData.expiryDate,
        sex: mrzData.sex,
        confidence: mrzData.confidence * bestResult.confidence,
        fieldConfidences: {
          firstName: 0.95,
          lastName: 0.95,
          documentNumber: 0.95,
          dateOfBirth: 0.9,
          expiryDate: 0.9,
          nationality: 0.9,
        },
        rawText,
      };
    }
  }

  // Fall back to Italian ID field extraction
  const italianFields = extractItalianIdFields(rawText);
  const fieldCount = Object.values(italianFields).filter((v) => v && v !== "id_card").length;
  const overallConfidence = Math.min(bestResult.confidence, fieldCount > 4 ? 0.7 : 0.4);

  return {
    documentType: italianFields.documentType ?? "id_card",
    firstName: italianFields.firstName ?? "",
    lastName: italianFields.lastName ?? "",
    dateOfBirth: italianFields.dateOfBirth ?? "",
    placeOfBirth: italianFields.placeOfBirth ?? "",
    nationality: italianFields.nationality ?? "",
    documentNumber: italianFields.documentNumber ?? "",
    issuedBy: italianFields.issuedBy ?? "",
    issueDate: "",
    expiryDate: italianFields.expiryDate ?? "",
    sex: italianFields.sex ?? "",
    confidence: overallConfidence,
    fieldConfidences: italianFields.fieldConfidences ?? {},
    rawText,
  };
}

// ─── GDPR Document Retention ───

export interface RetentionPolicy {
  maxDaysAfterCheckout: number;
  autoDelete: boolean;
  encryptAtRest: boolean;
}

export const DEFAULT_RETENTION_POLICY: RetentionPolicy = {
  maxDaysAfterCheckout: 365, // Italian law requires 1 year minimum for Alloggiati records
  autoDelete: true,
  encryptAtRest: true,
};

export function isDocumentExpired(checkoutDate: string, policy: RetentionPolicy = DEFAULT_RETENTION_POLICY): boolean {
  const checkout = new Date(checkoutDate);
  const expiryDate = new Date(checkout);
  expiryDate.setDate(expiryDate.getDate() + policy.maxDaysAfterCheckout);
  return new Date() > expiryDate;
}
