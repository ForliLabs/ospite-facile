import {
  processDocumentOcr,
  validateExtractedData,
  convertToAlloggiatiFormat,
  calculateRetentionDeadline,
  type DocumentType,
} from "@/lib/document-ocr";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === "ocr_process") {
      const { imageData, documentType } = body as {
        imageData: string;
        documentType: DocumentType;
      };

      if (!imageData || !documentType) {
        return Response.json(
          { error: "imageData e documentType sono obbligatori" },
          { status: 400 }
        );
      }

      const extracted = await processDocumentOcr(imageData, documentType);
      const validation = validateExtractedData(extracted);
      const alloggiatiData = convertToAlloggiatiFormat(extracted);

      return Response.json({
        extracted,
        validation,
        alloggiatiData,
      });
    }

    if (action === "validate") {
      const { extractedData } = body;
      if (!extractedData) {
        return Response.json({ error: "extractedData è obbligatorio" }, { status: 400 });
      }
      return Response.json(validateExtractedData(extractedData));
    }

    if (action === "retention_check") {
      const { checkOutDate } = body;
      if (!checkOutDate) {
        return Response.json({ error: "checkOutDate è obbligatorio" }, { status: 400 });
      }
      return Response.json(calculateRetentionDeadline(checkOutDate));
    }

    if (action === "convert_alloggiati") {
      const { extractedData } = body;
      const result = convertToAlloggiatiFormat(extractedData);
      if (!result) {
        return Response.json(
          { error: "Dati insufficienti per la conversione" },
          { status: 400 }
        );
      }
      return Response.json(result);
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
