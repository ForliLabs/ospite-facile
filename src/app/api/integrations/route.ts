import { integrationBus, getDeadLetterQueue, resolveDeadLetterEntry } from "@/lib/integration-bus";

export async function GET() {
  try {
    const health = await integrationBus.healthCheckAll();
    const deadLetters = await getDeadLetterQueue();

    return Response.json({
      integrations: health,
      deadLetterQueue: {
        total: deadLetters.length,
        pending: deadLetters.filter(e => e.status === 'pending').length,
        entries: deadLetters.slice(0, 50),
      },
    });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { deadLetterId, action } = await request.json();

    if (action === 'resolve' && deadLetterId) {
      const resolved = await resolveDeadLetterEntry(deadLetterId);
      return Response.json({ resolved });
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
