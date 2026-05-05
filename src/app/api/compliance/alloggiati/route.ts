import {
  AlloggiatiClient,
  getAlloggiatiConfigFromEnv,
  prepareSubmission,
  type AlloggiatiGuest,
  type AlloggiatiResponse,
} from "@/lib/alloggiati";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function extractReceiptId(receiptUrl?: string | null): string | undefined {
  if (!receiptUrl) return undefined;
  return receiptUrl.split("/").pop() ?? receiptUrl;
}

function normalizeGuest(input: Record<string, unknown>): AlloggiatiGuest {
  return {
    surname: String(input.surname ?? input.lastName ?? "").trim().toUpperCase(),
    name: String(input.name ?? input.firstName ?? "").trim().toUpperCase(),
    sex: String(input.sex ?? "M").toUpperCase() === "F" ? "F" : "M",
    dateOfBirth: String(input.dateOfBirth ?? ""),
    placeOfBirth: String(input.placeOfBirth ?? "").trim().toUpperCase(),
    provinceOfBirth: String(input.provinceOfBirth ?? input.province ?? "").trim().toUpperCase(),
    countryOfBirth: String(input.countryOfBirth ?? input.nationality ?? "IT").trim().toUpperCase(),
    citizenship: String(input.citizenship ?? input.nationality ?? "IT").trim().toUpperCase(),
    documentType:
      String(input.documentType ?? "id_card") === "passport"
        ? "passport"
        : String(input.documentType ?? "id_card") === "driving_license"
          ? "driving_license"
          : "id_card",
    documentNumber: String(input.documentNumber ?? input.number ?? "").trim().toUpperCase(),
    documentIssuedBy: String(input.documentIssuedBy ?? input.issuedBy ?? "").trim().toUpperCase(),
    documentIssuePlace: String(input.documentIssuePlace ?? input.documentIssuedBy ?? input.issuedBy ?? "")
      .trim()
      .toUpperCase(),
    documentExpiryDate: typeof input.documentExpiryDate === "string" ? input.documentExpiryDate : undefined,
    tipoAlloggiato: typeof input.tipoAlloggiato === "string" ? input.tipoAlloggiato : undefined,
  };
}

function deriveGuestsFromBooking(booking: {
  guestName: string;
  guests: number;
  guestDocuments: Array<{ ocrData: string }>;
  alloggiatiFiling: { guestData: string } | null;
}): AlloggiatiGuest[] {
  const fromExistingFiling = safeJsonParse<AlloggiatiGuest[]>(booking.alloggiatiFiling?.guestData, []);
  if (fromExistingFiling.length > 0) {
    return fromExistingFiling;
  }

  const fromDocuments = booking.guestDocuments
    .map((document) => safeJsonParse<Record<string, unknown>>(document.ocrData, {}))
    .filter((document) => Object.keys(document).length > 0)
    .map(normalizeGuest)
    .filter((guest) => guest.surname || guest.documentNumber);

  if (fromDocuments.length > 0) {
    return fromDocuments;
  }

  const [name, ...surnameParts] = booking.guestName.split(" ");
  const fallbackSurname = surnameParts.join(" ") || booking.guestName;

  return Array.from({ length: Math.max(1, booking.guests) }, (_, index) => ({
    surname: fallbackSurname.trim().toUpperCase(),
    name: index === 0 ? (name ?? "OSPITE").trim().toUpperCase() : `OSPITE ${index + 1}`,
    sex: "M",
    dateOfBirth: "",
    placeOfBirth: "",
    provinceOfBirth: "",
    countryOfBirth: "IT",
    citizenship: "IT",
    documentType: "id_card",
    documentNumber: "",
    documentIssuedBy: "",
    documentIssuePlace: "",
  }));
}

function getErrorStatus(response: AlloggiatiResponse): number {
  switch (response.errorCode) {
    case "SCHEDINA_DUPLICATA":
      return 409;
    case "DATI_OBBLIGATORI_MANCANTI":
    case "FORMATO_DATA_NON_VALIDO":
    case "DOCUMENTO_NON_VALIDO":
    case "DOCUMENTO_SCADUTO":
      return 422;
    default:
      return 502;
  }
}

export async function GET(request: NextRequest) {
  try {
    const bookingId = request.nextUrl.searchParams.get("bookingId");
    const receiptId = request.nextUrl.searchParams.get("receiptId");

    if (!bookingId && !receiptId) {
      const filings = await prisma.alloggiatiFilng.findMany({
        include: {
          booking: {
            include: { property: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return NextResponse.json(filings);
    }

    const filing = bookingId
      ? await prisma.alloggiatiFilng.findUnique({
          where: { bookingId },
          include: { booking: { include: { property: true } } },
        })
      : await prisma.alloggiatiFilng.findFirst({
          where: { receiptUrl: { contains: receiptId ?? "" } },
          include: { booking: { include: { property: true } } },
        });

    if (!filing) {
      return NextResponse.json({ error: "Invio Alloggiati non trovato" }, { status: 404 });
    }

    const resolvedReceiptId = receiptId ?? extractReceiptId(filing.receiptUrl);
    if (!resolvedReceiptId) {
      return NextResponse.json({ filing, remoteStatus: null });
    }

    const client = new AlloggiatiClient({
      ...getAlloggiatiConfigFromEnv(),
      questuraCode: getAlloggiatiConfigFromEnv().questuraCode ?? filing.booking.property.province,
    });
    const remoteStatus = await client.checkFilingStatus(resolvedReceiptId);
    const refreshedFiling = await prisma.alloggiatiFilng.findUnique({
      where: { id: filing.id },
      include: { booking: { include: { property: true } } },
    });

    return NextResponse.json({
      filing: refreshedFiling,
      remoteStatus,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const bookingId = typeof body.bookingId === "string" ? body.bookingId : "";

    if (!bookingId) {
      return NextResponse.json({ error: "bookingId obbligatorio" }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: true,
        guestDocuments: true,
        alloggiatiFiling: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Prenotazione non trovata" }, { status: 404 });
    }

    const rawGuests = Array.isArray(body.guests)
      ? body.guests
      : Array.isArray(body.guestData)
        ? body.guestData
        : body.guestData && typeof body.guestData === "object"
          ? [body.guestData]
          : [];

    const guests = rawGuests.length > 0
      ? rawGuests.map((guest: unknown) => normalizeGuest(guest as Record<string, unknown>))
      : deriveGuestsFromBooking(booking);

    const client = new AlloggiatiClient({
      ...getAlloggiatiConfigFromEnv(),
      questuraCode:
        (typeof body.questuraCode === "string" && body.questuraCode) ||
        getAlloggiatiConfigFromEnv().questuraCode ||
        booking.property.province,
    });

    const submission = prepareSubmission(booking.id, booking.propertyId, guests, booking.startDate);
    const result = await client.submitGuestData({
      ...submission,
      questuraCode:
        (typeof body.questuraCode === "string" && body.questuraCode) ||
        getAlloggiatiConfigFromEnv().questuraCode ||
        booking.property.province,
    });

    const filing = await prisma.alloggiatiFilng.findUnique({
      where: { bookingId },
      include: {
        booking: {
          include: { property: true },
        },
      },
    });

    if (!result.success) {
      return NextResponse.json(
        {
          error: result.errorMessage,
          code: result.errorCode,
          validationErrors: result.validationErrors,
          filing,
        },
        { status: getErrorStatus(result) }
      );
    }

    return NextResponse.json({
      filing,
      submission: result,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: 500 }
    );
  }
}
