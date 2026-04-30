import { getSession } from "@/lib/auth";
import { createGuestPortalToken } from "@/lib/data-service";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { bookingId } = await req.json();
    if (!bookingId || typeof bookingId !== "string") {
      return Response.json({ error: "bookingId mancante" }, { status: 400 });
    }

    const token = await createGuestPortalToken(bookingId);

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const portalUrl = `${baseUrl}/portal/${token.token}`;

    return Response.json({
      token: token.token,
      portalUrl,
      expiresAt: token.expiresAt,
    });
  } catch (error) {
    return Response.json(
      { error: "Errore nella creazione del link", details: error instanceof Error ? error.message : undefined },
      { status: 500 }
    );
  }
}
