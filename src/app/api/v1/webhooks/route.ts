import { getSession } from "@/lib/auth";
import {
  createWebhookSubscription,
  getUserWebhooks,
  deleteWebhook,
  getWebhookDeliveries,
  type WebhookEventType,
} from "@/lib/api-gateway";
import { verifyStateChangingRequest } from "@/lib/security";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const webhookId = searchParams.get("webhookId");

    if (webhookId) {
      const deliveries = await getWebhookDeliveries(webhookId, 20, session.userId);
      return Response.json({ deliveries });
    }

    return Response.json(await getUserWebhooks(session.userId));
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    if (!(await verifyStateChangingRequest(request))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { url, events } = await request.json() as {
      url: string;
      events: WebhookEventType[];
    };

    if (!url || !events?.length) {
      return Response.json({ error: "url e events sono obbligatori" }, { status: 400 });
    }

    const webhook = await createWebhookSubscription(session.userId, url, events);
    return Response.json(webhook, { status: 201 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await verifyStateChangingRequest(request))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { webhookId } = await request.json();
    const success = await deleteWebhook(webhookId, session.userId);
    return Response.json({ success });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
