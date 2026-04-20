// Feature 7: Stripe Subscription Billing
// SaaS subscription management with tiered pricing

export type PlanTier = "starter" | "host" | "professional" | "agency";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled" | "unpaid";

export interface PlanConfig {
  tier: PlanTier;
  name: string;
  priceMonthly: number;
  priceAnnual: number;
  propertyLimit: number;
  stripePriceIdMonthly: string;
  stripePriceIdAnnual: string;
  features: string[];
  recommended?: boolean;
}

export const PLANS: PlanConfig[] = [
  {
    tier: "starter",
    name: "Starter",
    priceMonthly: 19,
    priceAnnual: 190,
    propertyLimit: 2,
    stripePriceIdMonthly: "price_starter_monthly",
    stripePriceIdAnnual: "price_starter_annual",
    features: [
      "Fino a 2 proprietà",
      "Sync calendario base",
      "Promemoria compliance",
      "Messaggi automatici essenziali",
      "Supporto email",
    ],
  },
  {
    tier: "host",
    name: "Host",
    priceMonthly: 39,
    priceAnnual: 390,
    propertyLimit: 10,
    stripePriceIdMonthly: "price_host_monthly",
    stripePriceIdAnnual: "price_host_annual",
    features: [
      "Fino a 10 proprietà",
      "Canali illimitati",
      "Gestione pulizie e team",
      "Dashboard ricavi e occupazione",
      "Comunicazioni multi-lingua",
      "Tassa di soggiorno tracker",
      "Supporto prioritario",
    ],
    recommended: true,
  },
  {
    tier: "professional",
    name: "Professional",
    priceMonthly: 79,
    priceAnnual: 790,
    propertyLimit: 50,
    stripePriceIdMonthly: "price_professional_monthly",
    stripePriceIdAnnual: "price_professional_annual",
    features: [
      "Fino a 50 proprietà",
      "Prezzi dinamici avanzati",
      "Sito prenotazioni diretto",
      "Reportistica multi-proprietà",
      "Alloggiati Web auto-filing",
      "API access",
      "Account manager dedicato",
    ],
  },
  {
    tier: "agency",
    name: "Agenzia",
    priceMonthly: 5, // per property
    priceAnnual: 50,
    propertyLimit: 999,
    stripePriceIdMonthly: "price_agency_monthly",
    stripePriceIdAnnual: "price_agency_annual",
    features: [
      "Proprietà illimitate",
      "€5/proprietà/mese",
      "Tutte le funzionalità Professional",
      "White label",
      "API completa",
      "SLA garantito",
      "Onboarding personalizzato",
    ],
  },
];

export const TRIAL_DAYS = 30;

export function getPlan(tier: PlanTier): PlanConfig {
  return PLANS.find((p) => p.tier === tier) ?? PLANS[0];
}

export function canAddProperty(currentCount: number, tier: PlanTier): boolean {
  const plan = getPlan(tier);
  return currentCount < plan.propertyLimit;
}

export function getTrialEndDate(): Date {
  const end = new Date();
  end.setDate(end.getDate() + TRIAL_DAYS);
  return end;
}

export function isTrialExpired(trialEnd: Date | null): boolean {
  if (!trialEnd) return true;
  return new Date() > trialEnd;
}

export function formatPlanPrice(plan: PlanConfig, annual: boolean = false): string {
  const price = annual ? plan.priceAnnual : plan.priceMonthly;
  const period = annual ? "anno" : "mese";
  const suffix = plan.tier === "agency" ? "/proprietà" : "";
  return `€${price}/${period}${suffix}`;
}

export function getAnnualSavings(plan: PlanConfig): number {
  return plan.priceMonthly * 12 - plan.priceAnnual;
}

/**
 * Calculate usage-based billing for agency tier
 */
export function calculateAgencyBilling(propertyCount: number): {
  amount: number;
  breakdown: string;
} {
  const perPropertyRate = 5;
  const amount = propertyCount * perPropertyRate;
  return {
    amount,
    breakdown: `${propertyCount} proprietà × €${perPropertyRate}/mese`,
  };
}

/**
 * Create a Stripe Checkout Session configuration
 * In production, this would call Stripe API
 */
export function createCheckoutConfig(
  tier: PlanTier,
  annual: boolean,
  trialDays: number = TRIAL_DAYS
): {
  priceId: string;
  mode: string;
  trialDays: number;
  successUrl: string;
  cancelUrl: string;
} {
  const plan = getPlan(tier);
  return {
    priceId: annual ? plan.stripePriceIdAnnual : plan.stripePriceIdMonthly,
    mode: "subscription",
    trialDays,
    successUrl: "/dashboard/billing?success=true",
    cancelUrl: "/dashboard/billing?canceled=true",
  };
}

/**
 * Handle Stripe webhook events
 */
export function handleWebhookEvent(
  eventType: string,
  _data: Record<string, unknown>
): { action: string; details: string } {
  const handlers: Record<string, string> = {
    "checkout.session.completed": "activate_subscription",
    "invoice.paid": "update_payment",
    "invoice.payment_failed": "handle_failed_payment",
    "customer.subscription.updated": "update_subscription",
    "customer.subscription.deleted": "cancel_subscription",
  };

  return {
    action: handlers[eventType] || "unknown",
    details: `Processed ${eventType}`,
  };
}

export function getStatusBadgeColor(status: SubscriptionStatus): string {
  const colors: Record<SubscriptionStatus, string> = {
    trialing: "bg-blue-50 text-blue-700",
    active: "bg-emerald-50 text-emerald-700",
    past_due: "bg-amber-50 text-amber-700",
    canceled: "bg-slate-100 text-slate-500",
    unpaid: "bg-rose-50 text-rose-700",
  };
  return colors[status];
}

export function getStatusLabel(status: SubscriptionStatus): string {
  const labels: Record<SubscriptionStatus, string> = {
    trialing: "In prova",
    active: "Attivo",
    past_due: "Pagamento in ritardo",
    canceled: "Cancellato",
    unpaid: "Non pagato",
  };
  return labels[status];
}
