import { detectConflicts, parseICal, type ICalEventData } from "@/lib/ical";
import { jsonError, requireApiSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { verifyStateChangingRequest } from "@/lib/security";

function mapLocalBookingEvents(bookings: Array<{
  id: string;
  guestName: string;
  startDate: string;
  endDate: string;
}>, channel: string): ICalEventData[] {
  return bookings.map((booking) => ({
    uid: `booking-${booking.id}@ospite-facile`,
    summary: booking.guestName,
    dtStart: booking.startDate,
    dtEnd: booking.endDate,
    description: channel,
  }));
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  try {
    if (!(await verifyStateChangingRequest(request))) {
      return jsonError("Richiesta non valida", 403);
    }

    const body = await request.json() as { feedId?: string };
    if (!body.feedId) {
      return jsonError("feedId obbligatorio", 400);
    }

    const feed = await prisma.iCalFeed.findFirst({
      where: {
        id: body.feedId,
        direction: "import",
        property: {
          userId: auth.session.userId,
        },
      },
      include: {
        events: true,
        property: {
          include: {
            bookings: {
              orderBy: { startDate: "asc" },
            },
          },
        },
      },
    });

    if (!feed) {
      return jsonError("Feed iCal non trovato", 404);
    }

    await prisma.iCalFeed.update({
      where: { id: feed.id },
      data: { syncStatus: "syncing", errorMsg: null },
    });

    try {
      const response = await fetch(feed.feedUrl, {
        method: "GET",
        cache: "no-store",
        headers: {
          accept: "text/calendar,text/plain,*/*",
        },
      });

      if (!response.ok) {
        throw new Error(`Feed remoto non disponibile (${response.status})`);
      }

      const icalContent = await response.text();
      const externalEvents = parseICal(icalContent);
      const localEvents = mapLocalBookingEvents(feed.property.bookings, feed.channel);
      const conflicts = detectConflicts(localEvents, externalEvents, feed.channel);
      const syncedAt = new Date();

      await prisma.$transaction(async (tx) => {
        await tx.iCalEvent.deleteMany({ where: { feedId: feed.id } });

        if (externalEvents.length > 0) {
          await tx.iCalEvent.createMany({
            data: externalEvents.map((event) => ({
              feedId: feed.id,
              uid: event.uid,
              summary: event.summary,
              dtStart: event.dtStart,
              dtEnd: event.dtEnd,
              isBlock: Boolean(event.isBlock),
            })),
          });
        }

        await tx.channelConflict.deleteMany({
          where: {
            propertyId: feed.propertyId,
            sourceB: feed.channel,
            status: "open",
          },
        });

        if (conflicts.length > 0) {
          await tx.channelConflict.createMany({
            data: conflicts.map((conflict) => ({
              propertyId: feed.propertyId,
              dateStart: conflict.date.split(" - ")[0] ?? conflict.date,
              dateEnd: conflict.date.split(" - ")[1] ?? conflict.date,
              sourceA: conflict.sourceA,
              sourceB: conflict.sourceB,
              status: "open",
            })),
          });
        }

        await tx.iCalFeed.update({
          where: { id: feed.id },
          data: {
            lastSyncAt: syncedAt,
            syncStatus: "idle",
            errorMsg: null,
          },
        });
      });

      return Response.json({
        feedId: feed.id,
        imported: externalEvents.length,
        conflicts: conflicts.length,
        lastSyncAt: syncedAt.toISOString(),
      });
    } catch (syncError) {
      const message = syncError instanceof Error ? syncError.message : "Sync iCal non riuscito";
      await prisma.iCalFeed.update({
        where: { id: feed.id },
        data: {
          syncStatus: "error",
          errorMsg: message,
        },
      });

      return jsonError(message, 502);
    }
  } catch {
    return jsonError("Errore interno", 500);
  }
}
