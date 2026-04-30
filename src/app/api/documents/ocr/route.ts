import { getSession } from "@/lib/auth";
import { processDocument } from "@/lib/ocr-pipeline";
import { logger } from "@/lib/observability";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") ?? "";

    let imageData: ArrayBuffer;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("document") as File | null;
      if (!file) {
        return Response.json({ error: "File documento mancante" }, { status: 400 });
      }

      // Validate file type
      const allowedTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
      if (!allowedTypes.includes(file.type)) {
        return Response.json({ error: "Tipo file non supportato. Usa JPEG, PNG, WebP o PDF." }, { status: 400 });
      }

      // Validate size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        return Response.json({ error: "File troppo grande. Massimo 10MB." }, { status: 400 });
      }

      imageData = await file.arrayBuffer();
    } else if (contentType.includes("application/json")) {
      const body = await req.json();
      if (!body.imageBase64) {
        return Response.json({ error: "imageBase64 mancante" }, { status: 400 });
      }
      const base64Data = body.imageBase64.replace(/^data:image\/\w+;base64,/, "");
      imageData = Buffer.from(base64Data, "base64").buffer;
    } else {
      return Response.json({ error: "Content-Type non supportato" }, { status: 415 });
    }

    logger.info("ocr.processing.start", { userId: session.userId, size: imageData.byteLength });

    const result = await processDocument(imageData);

    logger.info("ocr.processing.complete", {
      userId: session.userId,
      confidence: result.confidence,
      documentType: result.documentType,
      fieldsExtracted: Object.keys(result.fieldConfidences).length,
    });

    return Response.json({
      success: true,
      data: {
        documentType: result.documentType,
        firstName: result.firstName,
        lastName: result.lastName,
        dateOfBirth: result.dateOfBirth,
        placeOfBirth: result.placeOfBirth,
        nationality: result.nationality,
        documentNumber: result.documentNumber,
        issuedBy: result.issuedBy,
        issueDate: result.issueDate,
        expiryDate: result.expiryDate,
        sex: result.sex,
        confidence: result.confidence,
        fieldConfidences: result.fieldConfidences,
      },
    });
  } catch (error) {
    logger.error("ocr.processing.error", { error: error instanceof Error ? error.message : String(error) });
    return Response.json({ error: "Errore nell'elaborazione del documento" }, { status: 500 });
  }
}
