import { requireApiSession, jsonError } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { validate, z } from "@/lib/validation";
import { validateBookingDates } from "@/lib/utils";

const bookingUpdateSchema = z.object({
  guestName: z.string().min(2).max(120).optional(),
  guestEmail: z.string().max(200).optional(),
  guestPhone: z.string().max(32).optional(),
  startDate: z.string().min(10).max(10).optional(),
  endDate: z.string().min(10).max(10).optional(),
  channel: z.string().min(2).max(50).optional(),
  guests: z.number().min(1).max(30).optional(),
  totalAmount: z.number().min(0).optional(),
  notes: z.string().max(2_000).optional(),
  checkInTime: z.string().max(5).optional(),
  checkoutTime: z.string().max(5).optional(),
});

async function getOwnedBooking(bookingId: string, userId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { property: { select: { id: true, userId: true } } },
  });
  if (!booking || booking.property.userId !== userId) return null;
  return booking;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const booking = await getOwnedBooking(id, auth.session.userId);
  if (!booking) {
    return jsonError("Prenotazione non trovata", 404);
  }

  const full = await prisma.booking.findUnique({
    where: { id },
    include: {
      property: { select: { id: true, name: true, city: true } },
      tassaRecord: true,
      alloggiatiFiling: true,
      communicationLogs: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  return Response.json(full);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const booking = await getOwnedBooking(id, auth.session.userId);
  if (!booking) {
    return jsonError("Prenotazione non trovata", 404);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Corpo della richiesta non valido", 400);
  }

  const result = validate(bookingUpdateSchema, body);
  if (!result.success) {
    return Response.json({ error: "Validazione fallita", details: result.errors }, { status: 400 });
  }

  const data = result.data;

  // If dates are being changed, validate them
  const newStart = data.startDate ?? booking.startDate;
  const newEnd = data.endDate ?? booking.endDate;
  const dateError = validateBookingDates(newStart, newEnd);
  if (dateError) {
    return jsonError(dateError, 400);
  }

  // Check overlaps if dates changed (exclude current booking)
  if (data.startDate || data.endDate) {
    const overlapping = await prisma.booking.findFirst({
      where: {
        propertyId: booking.propertyId,
        id: { not: id },
        startDate: { lt: newEnd },
        endDate: { gt: newStart },
      },
    });
    if (overlapping) {
      return jsonError("Esiste già una prenotazione per le date selezionate", 409);
    }
  }

  // Build update payload, only including defined fields
  const updateData: Record<string, unknown> = {};
  if (data.guestName !== undefined) updateData.guestName = data.guestName;
  if (data.guestEmail !== undefined) updateData.guestEmail = data.guestEmail;
  if (data.guestPhone !== undefined) updateData.guestPhone = data.guestPhone;
  if (data.startDate !== undefined) updateData.startDate = data.startDate;
  if (data.endDate !== undefined) updateData.endDate = data.endDate;
  if (data.channel !== undefined) updateData.channel = data.channel;
  if (data.guests !== undefined) updateData.guests = data.guests;
  if (data.totalAmount !== undefined) updateData.totalAmount = data.totalAmount;
  if (data.notes !== undefined) updateData.notes = data.notes;
  if (data.checkInTime !== undefined) updateData.checkInTime = data.checkInTime;
  if (data.checkoutTime !== undefined) updateData.checkoutTime = data.checkoutTime;

  const updated = await prisma.booking.update({
    where: { id },
    data: updateData,
    include: {
      property: { select: { id: true, name: true, city: true } },
      tassaRecord: true,
    },
  });

  return Response.json(updated);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const booking = await getOwnedBooking(id, auth.session.userId);
  if (!booking) {
    return jsonError("Prenotazione non trovata", 404);
  }

  await prisma.booking.delete({ where: { id } });

  return Response.json({ success: true });
}
