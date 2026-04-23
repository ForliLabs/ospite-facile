import { prisma } from "@/lib/prisma";
import { isValidTransition, getTransitionAction } from "@/lib/booking-lifecycle";

export async function GET() {
  try {
    const lifecycles = await prisma.bookingLifecycle.findMany({
      include: { events: { orderBy: { executedAt: "desc" }, take: 10 } },
      orderBy: { updatedAt: "desc" },
    });
    return Response.json(lifecycles);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { bookingId, automationMode = "suggest" } = await request.json();

    if (!bookingId) {
      return Response.json({ error: "bookingId è obbligatorio" }, { status: 400 });
    }

    const lifecycle = await prisma.bookingLifecycle.upsert({
      where: { bookingId },
      update: { automationMode },
      create: {
        bookingId,
        state: "created",
        automationMode,
      },
      include: { events: true },
    });

    return Response.json(lifecycle);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { bookingId, targetState, trigger = "manual" } = await request.json();

    if (!bookingId || !targetState) {
      return Response.json({ error: "bookingId e targetState sono obbligatori" }, { status: 400 });
    }

    const lifecycle = await prisma.bookingLifecycle.findUnique({ where: { bookingId } });
    if (!lifecycle) {
      return Response.json({ error: "Lifecycle non trovato" }, { status: 404 });
    }

    if (!isValidTransition(lifecycle.state as Parameters<typeof isValidTransition>[0], targetState)) {
      return Response.json(
        { error: `Transizione non valida: ${lifecycle.state} → ${targetState}` },
        { status: 400 }
      );
    }

    const action = getTransitionAction(
      lifecycle.state as Parameters<typeof isValidTransition>[0],
      targetState
    ) ?? "";

    const updated = await prisma.bookingLifecycle.update({
      where: { bookingId },
      data: {
        state: targetState,
        lastTransitionAt: new Date(),
        events: {
          create: {
            fromState: lifecycle.state,
            toState: targetState,
            trigger,
            featureAction: action,
            status: "success",
          },
        },
      },
      include: { events: { orderBy: { executedAt: "desc" } } },
    });

    return Response.json(updated);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
