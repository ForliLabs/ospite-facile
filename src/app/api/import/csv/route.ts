import { getSession } from "@/lib/auth";
import { importFromCsv, parseAirbnbCsv, type ParsedCsvImportData } from "@/lib/csv-import";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function isParsedCsvImportData(value: unknown): value is ParsedCsvImportData {
  if (!value || typeof value !== "object") return false;

  const candidate = value as ParsedCsvImportData;
  return Array.isArray(candidate.bookings) && Array.isArray(candidate.properties) && Array.isArray(candidate.errors);
}

async function readCsvContent(request: NextRequest): Promise<string> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file") ?? formData.get("csv") ?? formData.get("document");

    if (!(file instanceof File)) {
      throw new Error("File CSV mancante");
    }

    return file.text();
  }

  const body = await request.json();
  if (typeof body.csvContent === "string") {
    return body.csvContent;
  }

  throw new Error("csvContent obbligatorio");
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    const csvContent = await readCsvContent(request);
    const preview = parseAirbnbCsv(csvContent);

    return NextResponse.json({
      preview,
      summary: {
        bookings: preview.bookings.length,
        properties: preview.properties.length,
        errors: preview.errors.length,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: 400 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    let parsedData: ParsedCsvImportData;
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
      const body = await request.json();
      if (isParsedCsvImportData(body.parsedData)) {
        parsedData = body.parsedData;
      } else if (typeof body.csvContent === "string") {
        parsedData = parseAirbnbCsv(body.csvContent);
      } else {
        return NextResponse.json({ error: "parsedData o csvContent obbligatori" }, { status: 400 });
      }
    } else {
      parsedData = parseAirbnbCsv(await readCsvContent(request));
    }

    if (parsedData.bookings.length === 0) {
      return NextResponse.json(
        { error: parsedData.errors[0] ?? "Nessuna prenotazione valida da importare", preview: parsedData },
        { status: 400 }
      );
    }

    const result = await importFromCsv(session.userId, parsedData);

    return NextResponse.json({
      result,
      preview: {
        bookings: parsedData.bookings.length,
        properties: parsedData.properties.length,
        errors: parsedData.errors,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: 400 }
    );
  }
}
