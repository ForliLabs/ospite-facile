import { requireApiSession, getOwnedProperty, jsonError } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { validate, bookingSchema } from "@/lib/validation";
import { calculateTouristTax } from "@/lib/tax-calculator";
import { validateBookingDates, calculateNightCount } from "@/lib/utils";

export async function GET() {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  const propertyIds = (
    await prisma.property.findMany({
      where: { userId: auth.session.userId },
      select: { id: true },
    })
  ).map((p) => p.id);

  if (propertyIds.length === 0) {
    return Response.json([]);
  }

  const bookings = await prisma.booking.findMany({
    where: { propertyId: { in: propertyIds } },
    include: { property: { select: { id: true, name: true, city: true } } },
    orderBy: { startDate: "asc" },
  });

  return Response.json(bookings);
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Corpo della richiesta non valido", 400);
  }

  const result = validate(bookingSchema, body);
  if (!result.success) {
    return Response.json({ error: "Validazione fallita", details: result.errors }, { status: 400 });
  }

  const { propertyId, guestName, startDate, endDate, channel, guests } = result.data;

  // Verify property ownership
  const property = await getOwnedProperty(propertyId, auth.session.userId);
  if (!property) {
    return jsonError("Proprietà non trovata o non autorizzata", 404);
  }

  // Date validation
  const dateError = validateBookingDates(startDate, endDate);
  if (dateError) {
    return jsonError(dateError, 400);
  }

  // Overlap check
  const overlapping = await prisma.booking.findFirst({
    where: {
      propertyId,
      startDate: { lt: endDate },
      endDate: { gt: startDate },
    },
  });
  if (overlapping) {
    return jsonError("Esiste già una prenotazione per le date selezionate", 409);
  }

  // Calculate nights for tax (timezone-safe)
  const nightCount = calculateNightCount(startDate, endDate);

  // Create booking with side effects in a transaction
  const booking = await prisma.$transaction(async (tx) => {
    const newBooking = await tx.booking.create({
      data: {
        propertyId,
        guestName,
        guestEmail: result.data.guestEmail ?? "",
        guestPhone: result.data.guestPhone ?? "",
        startDate,
        endDate,
        channel,
        guests,
        totalAmount: result.data.totalAmount ?? 0,
        notes: result.data.notes ?? "",
      },
    });

    // Side effect: create lifecycle record
    await tx.bookingLifecycle.create({
      data: {
        bookingId: newBooking.id,
        state: "created",
        automationMode: "suggest",
        events: {
          create: {
            fromState: "created",
            toState: "created",
            trigger: "auto",
            featureAction: "booking.create",
            status: "success",
          },
        },
      },
    });

    // Side effect: calculate and record tourist tax
    const taxCalc = calculateTouristTax(property.city, guests, nightCount);
    if (taxCalc.totalTax > 0) {
      await tx.tassaDiSoggiorno.create({
        data: {
          bookingId: newBooking.id,
          municipality: taxCalc.municipality,
          ratePerPerson: taxCalc.ratePerPerson,
          totalGuests: taxCalc.totalGuests,
          exemptGuests: taxCalc.exemptGuests,
          nights: taxCalc.nights,
          totalTax: taxCalc.totalTax,
        },
      });
    }

    return newBooking;
  });

  const full = await prisma.booking.findUnique({
    where: { id: booking.id },
    include: {
      property: { select: { id: true, name: true, city: true } },
      tassaRecord: true,
    },
  });

  return Response.json(full, { status: 201 });
}
