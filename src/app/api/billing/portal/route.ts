import { getSession } from "@/lib/auth";
import { StripeServiceError, stripeService } from "@/lib/stripe-billing";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

interface PortalRequestBody {
  returnUrl?: string;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as PortalRequestBody;
    const status = await stripeService.getSubscriptionStatus(session.userId);
    const customerId = status.subscription?.stripeCustomerId ?? (stripeService.isTestMode() ? `cus_mock_${session.userId.slice(-8)}` : null);

    if (!customerId) {
      return NextResponse.json({ error: "Cliente Stripe non trovato" }, { status: 404 });
    }

    const returnUrl = body.returnUrl ?? `${request.nextUrl.origin}/dashboard/billing`;
    const portal = await stripeService.createCustomerPortalSession(customerId, returnUrl);

    return NextResponse.json({
      url: portal.url,
      sessionId: portal.sessionId,
      isMock: portal.isMock,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Errore durante la creazione del portal";
    const status = error instanceof StripeServiceError ? error.statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
