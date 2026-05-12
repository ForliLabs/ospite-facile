import { revalidatePath } from "next/cache";
import { jsonError, requireApiSession } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { communicationDispatchSchema, validate } from "@/lib/validation";

const allowedChannels = new Set(["email", "whatsapp", "in_app"]);

export async function GET() {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  try {
    const templates = await prisma.communicationTemplate.findMany({
      where: { isActive: true },
      orderBy: [{ trigger: "asc" }, { language: "asc" }],
    });

    return Response.json(templates);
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
    const body = await request.json();
    const validation = validate(communicationDispatchSchema, body);
    if (!validation.success) {
      return jsonError(validation.errors.join(", "), 400);
    }

    const channel = validation.data.channel.trim().toLowerCase();
    if (!allowedChannels.has(channel)) {
      return jsonError("Canale non supportato", 400);
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id: validation.data.bookingId,
        property: { userId: auth.session.userId },
      },
      include: {
        property: true,
      },
    });

    if (!booking) {
      return jsonError("Prenotazione non trovata", 404);
    }

    const trigger = validation.data.trigger?.trim();
    const message = validation.data.message.trim();

    const log = await prisma.communicationLog.create({
      data: {
        bookingId: booking.id,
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

    revalidatePath("/dashboard/communications");
    revalidatePath(`/dashboard/properties/${booking.propertyId}`);

    return Response.json(log, { status: 201 });
  } catch {
    return jsonError("Errore interno", 500);
  }
}
