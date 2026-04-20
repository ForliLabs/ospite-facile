import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const templates = await prisma.communicationTemplate.findMany({
      orderBy: [{ trigger: "asc" }, { language: "asc" }],
    });

    return Response.json(templates);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { bookingId, channel, message, trigger } = await request.json();

    if (!bookingId || !channel || !message) {
      return Response.json(
        { error: "bookingId, channel e message sono obbligatori" },
        { status: 400 }
      );
    }

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) {
      return Response.json({ error: "Prenotazione non trovata" }, { status: 404 });
    }

    const log = await prisma.communicationLog.create({
      data: {
        bookingId,
        channel,
        body: message,
        subject: trigger ? `Trigger: ${trigger}` : "Messaggio manuale",
        status: "sent",
        sentAt: new Date(),
        timestamp: new Date().toISOString(),
        note: trigger ?? "manual",
      },
      include: {
        booking: {
          include: { property: true },
        },
      },
    });

    return Response.json(log);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
