import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const bookings = await prisma.booking.findMany({
      include: { property: { select: { id: true, name: true } } },
      orderBy: { startDate: "asc" },
    });

    const blocks = await prisma.calendarBlock.findMany({
      orderBy: { startDate: "asc" },
    });

    const cleaningTasks = await prisma.cleaningTask.findMany({
      include: { property: { select: { id: true, name: true } } },
      orderBy: { scheduledAt: "asc" },
    });

    // Filter by date range if provided
    const filteredBookings = startDate && endDate
      ? bookings.filter((b) => b.startDate <= endDate && b.endDate >= startDate)
      : bookings;

    const filteredBlocks = startDate && endDate
      ? blocks.filter((b) => b.startDate <= endDate && b.endDate >= startDate)
      : blocks;

    return Response.json({
      bookings: filteredBookings.map((b) => ({
        id: b.id,
        propertyId: b.propertyId,
        propertyName: b.property.name,
        guestName: b.guestName,
        startDate: b.startDate,
        endDate: b.endDate,
        channel: b.channel,
        type: "booking" as const,
      })),
      blocks: filteredBlocks.map((b) => ({
        id: b.id,
        propertyId: b.propertyId,
        startDate: b.startDate,
        endDate: b.endDate,
        reason: b.reason,
        notes: b.notes,
        type: "block" as const,
      })),
      cleaningTasks: cleaningTasks.map((c) => ({
        id: c.id,
        propertyId: c.propertyId,
        propertyName: c.property.name,
        scheduledDate: c.scheduledAt?.toISOString().split("T")[0] ?? "",
        status: c.status,
        type: "cleaning" as const,
      })),
    });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { action, ...data } = await request.json();

    if (action === "block") {
      const { propertyIds, startDate, endDate, reason, notes } = data;

      if (!propertyIds?.length || !startDate || !endDate) {
        return Response.json({ error: "propertyIds, startDate e endDate sono obbligatori" }, { status: 400 });
      }

      const blocks = await Promise.all(
        propertyIds.map((propertyId: string) =>
          prisma.calendarBlock.create({
            data: { propertyId, startDate, endDate, reason: reason ?? "", notes: notes ?? "" },
          })
        )
      );

      return Response.json(blocks);
    }

    if (action === "unblock") {
      await prisma.calendarBlock.delete({ where: { id: data.blockId } });
      return Response.json({ success: true });
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
