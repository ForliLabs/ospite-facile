import { StripeServiceError, stripeService } from "@/lib/stripe-billing";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.text();
    const signature = request.headers.get("stripe-signature") ?? "";
    const result = await stripeService.handleWebhookEvent(payload, signature);

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Errore nella gestione del webhook";
    const status = error instanceof StripeServiceError ? error.statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
