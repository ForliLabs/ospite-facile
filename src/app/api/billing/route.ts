import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PLANS, createCheckoutConfig } from "@/lib/stripe-billing";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autorizzato" }, { status: 401 });
    }

    const subscription = await prisma.subscription.findFirst({
      where: { userId: session.userId },
      orderBy: { updatedAt: "desc" },
    });

    const plan = PLANS.find((entry) => entry.tier === (subscription?.planTier ?? session.planTier)) ?? PLANS[0];

    return Response.json({ subscription, plan });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autorizzato" }, { status: 401 });
    }

    const { planTier, annual } = await request.json();
    const plan = PLANS.find((entry) => entry.tier === planTier);

    if (!plan) {
      return Response.json({ error: "Piano non valido" }, { status: 400 });
    }

    const checkout = createCheckoutConfig(plan.tier, Boolean(annual));
    const current = await prisma.subscription.findFirst({
      where: { userId: session.userId },
      orderBy: { updatedAt: "desc" },
    });

    const subscription = current
      ? await prisma.subscription.update({
          where: { id: current.id },
          data: {
            planTier: plan.tier,
            stripePriceId: checkout.priceId,
            propertyLimit: plan.propertyLimit,
          },
        })
      : await prisma.subscription.create({
          data: {
            userId: session.userId,
            planTier: plan.tier,
            stripePriceId: checkout.priceId,
            propertyLimit: plan.propertyLimit,
            status: "trialing",
          },
        });

    return Response.json({ subscription, checkout, plan });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
