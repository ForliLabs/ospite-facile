import { getSession } from "@/lib/auth";
import { StripeServiceError, stripeService } from "@/lib/stripe-billing";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }

    const [subscription, usage, limits] = await Promise.all([
      stripeService.getSubscriptionStatus(session.userId),
      stripeService.getUsageMetrics(session.userId),
      stripeService.enforcePlanLimits(session.userId),
    ]);

    return NextResponse.json({
      subscription,
      usage,
      limits,
      links: {
        checkout: `${request.nextUrl.origin}/api/billing/checkout`,
        portal: `${request.nextUrl.origin}/api/billing/portal`,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Errore nel recupero stato billing";
    const status = error instanceof StripeServiceError ? error.statusCode : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
