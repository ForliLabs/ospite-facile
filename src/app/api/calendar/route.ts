import { getOwnedPropertyIds, jsonError, requireApiSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  try {
    const propertyIds = await getOwnedPropertyIds(auth.session.userId);
    if (propertyIds.length === 0) {
      return Response.json({ bookings: [], blocks: [], cleaningTasks: [] });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const [bookings, blocks, cleaningTasks] = await Promise.all([
      prisma.booking.findMany({
        where: { propertyId: { in: propertyIds } },
        include: { property: { select: { id: true, name: true } } },
        orderBy: { startDate: "asc" },
      }),
      prisma.calendarBlock.findMany({
        where: { propertyId: { in: propertyIds } },
        orderBy: { startDate: "asc" },
      }),
      prisma.cleaningTask.findMany({
        where: { propertyId: { in: propertyIds } },
        include: { property: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const filteredBookings = startDate && endDate
      ? bookings.filter((booking) => booking.startDate <= endDate && booking.endDate >= startDate)
      : bookings;

    const filteredBlocks = startDate && endDate
      ? blocks.filter((block) => block.startDate <= endDate && block.endDate >= startDate)
      : blocks;

    return Response.json({
      bookings: filteredBookings.map((booking) => ({
        id: booking.id,
        propertyId: booking.propertyId,
        propertyName: booking.property.name,
        guestName: booking.guestName,
        startDate: booking.startDate,
        endDate: booking.endDate,
        channel: booking.channel,
        type: "booking" as const,
      })),
      blocks: filteredBlocks.map((block) => ({
        id: block.id,
        propertyId: block.propertyId,
        startDate: block.startDate,
        endDate: block.endDate,
        reason: block.reason,
        notes: block.notes,
        type: "block" as const,
      })),
      cleaningTasks: cleaningTasks.map((task) => ({
        id: task.id,
        propertyId: task.propertyId,
        propertyName: task.property.name,
        scheduledDate: task.scheduledAt?.toISOString().split("T")[0] ?? "",
        status: task.status,
        type: "cleaning" as const,
      })),
    });
  } catch {
    return jsonError("Errore interno", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  try {
    const propertyIds = await getOwnedPropertyIds(auth.session.userId);
    const { action, ...data } = await request.json() as {
      action?: string;
      propertyIds?: string[];
      startDate?: string;
      endDate?: string;
      reason?: string;
      notes?: string;
      blockId?: string;
    };

    if (action === "block") {
      const selectedPropertyIds = data.propertyIds ?? [];
      const isAuthorized = selectedPropertyIds.every((propertyId) => propertyIds.includes(propertyId));

      if (!selectedPropertyIds.length || !data.startDate || !data.endDate) {
        return jsonError("propertyIds, startDate e endDate sono obbligatori", 400);
      }

      if (!isAuthorized) {
        return jsonError("Una o più proprietà non sono autorizzate", 403);
      }

      const blocks = await Promise.all(
        selectedPropertyIds.map((propertyId) =>
          prisma.calendarBlock.create({
            data: {
              propertyId,
              startDate: data.startDate!,
              endDate: data.endDate!,
              reason: data.reason ?? "",
              notes: data.notes ?? "",
            },
          })
        )
      );

      return Response.json(blocks);
    }

    if (action === "unblock") {
      if (!data.blockId) {
        return jsonError("blockId obbligatorio", 400);
      }

      const block = await prisma.calendarBlock.findFirst({
        where: {
          id: data.blockId,
          propertyId: { in: propertyIds },
        },
      });

      if (!block) {
        return jsonError("Blocco non trovato", 404);
      }

      await prisma.calendarBlock.delete({ where: { id: block.id } });
      return Response.json({ success: true });
    }

    return jsonError("Azione non valida", 400);
  } catch {
    return jsonError("Errore interno", 500);
  }
}
