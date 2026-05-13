import { getSession } from "@/lib/auth";
import { createGuestPortalToken } from "@/lib/data-service";
import { prisma } from "@/lib/prisma";
import { verifyStateChangingRequest } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    if (!(await verifyStateChangingRequest(req))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const { bookingId } = await req.json();
    if (!bookingId || typeof bookingId !== "string") {
      return Response.json({ error: "bookingId mancante" }, { status: 400 });
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        property: {
          userId: session.userId,
        },
      },
      select: { id: true },
    });

    if (!booking) {
      return Response.json({ error: "Prenotazione non trovata" }, { status: 404 });
    }

    const token = await createGuestPortalToken(bookingId);

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const portalUrl = `${baseUrl}/portal/${token.token}`;

    return Response.json({
      token: token.token,
      portalUrl,
      expiresAt: token.expiresAt,
    });
  } catch {
    return Response.json(
      { error: "Errore nella creazione del link" },
      { status: 500 }
    );
  }
}
