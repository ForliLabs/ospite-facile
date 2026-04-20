import { prisma } from "@/lib/prisma";
import { handleWebhookEvent } from "@/lib/stripe-billing";

const statusByEvent: Record<string, string> = {
  "checkout.session.completed": "active",
  "invoice.paid": "active",
  "invoice.payment_failed": "past_due",
  "customer.subscription.updated": "active",
  "customer.subscription.deleted": "canceled",
};

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const event = rawBody ? JSON.parse(rawBody) : {};
    const eventType = typeof event.type === "string" ? event.type : "";

    if (!eventType) {
      return Response.json({ error: "Evento webhook non valido" }, { status: 400 });
    }

    const payload = event.data?.object ?? {};
    const result = handleWebhookEvent(eventType, payload);
    const stripeSubId =
      typeof payload.subscription === "string"
        ? payload.subscription
        : eventType.startsWith("customer.subscription.") && typeof payload.id === "string"
          ? payload.id
          : null;
    const stripeCustomerId = typeof payload.customer === "string" ? payload.customer : null;
    const nextStatus = statusByEvent[eventType];

    if (nextStatus && (stripeSubId || stripeCustomerId)) {
      await prisma.subscription.updateMany({
        where: stripeSubId
          ? { stripeSubId }
          : { stripeCustomerId: stripeCustomerId ?? "" },
        data: {
          status: nextStatus,
          stripeSubId: stripeSubId ?? undefined,
          stripeCustomerId: stripeCustomerId ?? undefined,
        },
      });
    }

    return Response.json({ received: true, result });
  } catch {
    return Response.json({ error: "Payload webhook non valido" }, { status: 400 });
  }
}
