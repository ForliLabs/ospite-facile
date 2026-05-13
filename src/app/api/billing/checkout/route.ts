import { getSession } from "@/lib/auth";
import { StripeServiceError, createCheckoutConfig, getPlan, stripeService, type PlanTier } from "@/lib/stripe-billing";
import { verifyStateChangingRequest } from "@/lib/security";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

interface CheckoutRequestBody {
  planTier?: PlanTier;
  annual?: boolean;
  priceId?: string;
  successUrl?: string;
  cancelUrl?: string;
}

export async function POST(request: NextRequest) {
  try {
    if (!(await verifyStateChangingRequest(request))) {
      return NextResponse.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as CheckoutRequestBody;
    const annual = Boolean(body.annual);
    const selectedPlan = body.planTier ? getPlan(body.planTier) : null;
    const fallbackConfig = createCheckoutConfig(selectedPlan?.tier ?? "starter", annual);
    const priceId = body.priceId ?? (selectedPlan ? fallbackConfig.priceId : null);

    if (!priceId) {
      return NextResponse.json({ error: "priceId o planTier obbligatorio" }, { status: 400 });
    }

    const successUrl = body.successUrl ?? `${request.nextUrl.origin}${fallbackConfig.successUrl}`;
    const cancelUrl = body.cancelUrl ?? `${request.nextUrl.origin}${fallbackConfig.cancelUrl}`;
    const checkout = await stripeService.createCheckoutSession(
      session.userId,
      priceId,
      successUrl,
      cancelUrl
    );

    return NextResponse.json({
      url: checkout.url,
      sessionId: checkout.sessionId,
      customerId: checkout.customerId,
      subscriptionId: checkout.subscriptionId,
      isMock: checkout.isMock,
      planTier: selectedPlan?.tier ?? session.planTier,
    });
  } catch (error) {
    const status = error instanceof StripeServiceError ? error.statusCode : 500;
    return NextResponse.json({ error: "Errore durante la creazione del checkout" }, { status });
  }
}
