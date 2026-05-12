import { integrationBus, getDeadLetterQueue, resolveDeadLetterEntry } from "@/lib/integration-bus";
import { jsonError, requireApiSession } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  try {
    const health = await integrationBus.healthCheckAll();
    const deadLetters = await getDeadLetterQueue();

    return Response.json({
      integrations: health,
      deadLetterQueue: {
        total: deadLetters.length,
        pending: deadLetters.filter((entry) => entry.status === "pending").length,
        entries: deadLetters.slice(0, 50),
      },
    });
  } catch {
    return jsonError("Errore interno", 500);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  try {
    const { deadLetterId, action } = await request.json() as {
      deadLetterId?: string;
      action?: string;
    };

    if (action === "resolve" && deadLetterId) {
      const resolved = await resolveDeadLetterEntry(deadLetterId);
      return Response.json({ resolved });
    }

    return jsonError("Azione non valida", 400);
  } catch {
    return jsonError("Errore interno", 500);
  }
}
