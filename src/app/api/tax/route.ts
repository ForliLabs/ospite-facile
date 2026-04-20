import { prisma } from "@/lib/prisma";
import { calculateTouristTax } from "@/lib/tax-calculator";

export async function GET() {
  try {
    const records = await prisma.tassaDiSoggiorno.findMany({
      include: {
        booking: {
          include: { property: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return Response.json(records);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { bookingId, municipality, guests, childGuests = 0, nights } = await request.json();

    if (!bookingId || !municipality || typeof guests !== "number" || typeof nights !== "number") {
      return Response.json(
        { error: "bookingId, municipality, guests e nights sono obbligatori" },
        { status: 400 }
      );
    }

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) {
      return Response.json({ error: "Prenotazione non trovata" }, { status: 404 });
    }

    const rule = await prisma.municipalityTaxRule.findFirst({
      where: { municipality, isActive: true },
    });

    const calculation = calculateTouristTax(municipality, guests, nights, childGuests, rule ?? undefined);

    const record = await prisma.tassaDiSoggiorno.upsert({
      where: { bookingId },
      update: {
        municipality: calculation.municipality,
        ratePerPerson: calculation.ratePerPerson,
        totalGuests: calculation.totalGuests,
        exemptGuests: calculation.exemptGuests,
        nights: calculation.nights,
        totalTax: calculation.totalTax,
      },
      create: {
        bookingId,
        municipality: calculation.municipality,
        ratePerPerson: calculation.ratePerPerson,
        totalGuests: calculation.totalGuests,
        exemptGuests: calculation.exemptGuests,
        nights: calculation.nights,
        totalTax: calculation.totalTax,
      },
      include: {
        booking: {
          include: { property: true },
        },
      },
    });

    return Response.json({ record, calculation, rule });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
