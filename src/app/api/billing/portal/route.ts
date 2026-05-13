import { getSession } from "@/lib/auth";
import { StripeServiceError, stripeService } from "@/lib/stripe-billing";
import { verifyStateChangingRequest } from "@/lib/security";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

interface PortalRequestBody {
  returnUrl?: string;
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
    const status = error instanceof StripeServiceError ? error.statusCode : 500;
    return NextResponse.json({ error: "Errore durante la creazione del portale Stripe" }, { status });
  }
}
