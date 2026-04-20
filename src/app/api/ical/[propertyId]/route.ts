import { prisma } from "@/lib/prisma";
import { generateICal, type ICalEventData } from "@/lib/ical";

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ propertyId: string }> }
) {
  try {
    const { propertyId } = await params;
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        bookings: {
          orderBy: { startDate: "asc" },
        },
      },
    });

    if (!property) {
      return Response.json({ error: "Proprietà non trovata" }, { status: 404 });
    }

    const events: ICalEventData[] = property.bookings.map((booking) => ({
      uid: `booking-${booking.id}@ospite-facile`,
      summary: `Prenotazione - ${booking.guestName}`,
      dtStart: booking.startDate,
      dtEnd: booking.endDate,
      description: `${booking.channel} • ${booking.guests} ospiti`,
    }));

    const calendar = generateICal(property.name, events);

    return new Response(calendar, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `inline; filename="${slugify(property.name || property.id)}.ics"`,
      },
    });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
