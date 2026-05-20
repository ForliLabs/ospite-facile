import {
  calculateRetentionDeadline,
  convertToAlloggiatiFormat,
  processDocumentOcr,
  validateExtractedData,
  type DocumentType,
} from "@/lib/document-ocr";
import { validateGuestPortalToken } from "@/lib/data-service";
import { prisma } from "@/lib/prisma";
import {
  createRateLimiter,
  encryptPii,
  getClientIp,
  verifyStateChangingRequest,
} from "@/lib/security";

const portalUploadLimiter = createRateLimiter(60 * 60 * 1000, 20);

function isDocumentType(value: unknown): value is DocumentType {
  return value === "passport" || value === "id_card" || value === "driving_license";
}

export async function POST(request: Request) {
  try {
    if (!(await verifyStateChangingRequest(request))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const { token, documentType, imageData, guestName, fileName } = await request.json();

    if (typeof token !== "string" || !token) {
      return Response.json({ error: "Token portale mancante" }, { status: 400 });
    }

    if (!isDocumentType(documentType)) {
      return Response.json({ error: "Tipo documento non valido" }, { status: 400 });
    }

    if (typeof imageData !== "string" || !imageData.startsWith("data:")) {
      return Response.json({ error: "Documento non valido" }, { status: 400 });
    }

    if (imageData.length > 8_000_000) {
      return Response.json({ error: "Il file è troppo grande" }, { status: 413 });
    }

    const rateLimit = portalUploadLimiter.check(`${getClientIp(request)}:${token}`);
    if (!rateLimit.allowed) {
      return Response.json({ error: "Troppi tentativi di upload. Riprova più tardi." }, { status: 429 });
    }

    const portalToken = await validateGuestPortalToken(token).catch(() => null);
    if (!portalToken) {
      return Response.json({ error: "Link portale non valido o scaduto" }, { status: 404 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: portalToken.bookingId },
      select: {
        id: true,
        guestName: true,
        endDate: true,
      },
    });

    if (!booking) {
      return Response.json({ error: "Prenotazione non trovata" }, { status: 404 });
    }

    const extracted = await processDocumentOcr(imageData, documentType);
    const validation = validateExtractedData(extracted);
    const alloggiatiData = convertToAlloggiatiFormat(extracted);
    const retention = calculateRetentionDeadline(booking.endDate);
    const safeGuestName = typeof guestName === "string" && guestName.trim() ? guestName.trim() : booking.guestName;
    const encryptedImage = await encryptPii({
      fileName: typeof fileName === "string" ? fileName : "document-upload",
      imageData,
      guestName: safeGuestName,
    });
    const encryptedOcr = await encryptPii({
      guestName: safeGuestName,
      extracted,
      validation,
      alloggiatiData,
      retention,
    });

    const document = await prisma.guestDocument.create({
      data: {
        bookingId: booking.id,
        type: documentType,
        number: extracted.documentNumber,
        issuedBy: extracted.issuedBy,
        expiryDate: extracted.expiryDate,
        photoUrl: encryptedImage,
        status: validation.errors.length ? "rejected" : "pending",
        ocrData: encryptedOcr,
      },
      select: {
        id: true,
        type: true,
        status: true,
        createdAt: true,
      },
    });

    return Response.json({
      document: {
        ...document,
        createdAt: document.createdAt.toISOString(),
      },
      validation,
      alloggiatiReady: Boolean(alloggiatiData),
      retention,
    });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
