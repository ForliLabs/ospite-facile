import { prisma } from "@/lib/prisma";

function toJsonString(value: unknown) {
  return typeof value === "string" ? value : JSON.stringify(value ?? {});
}

export async function GET() {
  try {
    const filings = await prisma.alloggiatiFilng.findMany({
      include: {
        booking: {
          include: { property: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(filings);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { bookingId, guestData } = await request.json();

    if (!bookingId) {
      return Response.json({ error: "bookingId obbligatorio" }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) {
      return Response.json({ error: "Prenotazione non trovata" }, { status: 404 });
    }

    const filing = await prisma.alloggiatiFilng.upsert({
      where: { bookingId },
      update: {
        guestData: toJsonString(guestData),
        status: "Inviato",
        filedAt: new Date(),
        errorMsg: null,
      },
      create: {
        bookingId,
        guestData: toJsonString(guestData),
        status: "Inviato",
        filedAt: new Date(),
      },
      include: {
        booking: {
          include: { property: true },
        },
      },
    });

    return Response.json(filing);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
