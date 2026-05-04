import { verifyStripeWebhook } from "@/lib/integration-bus";
import { prisma } from "@/lib/prisma";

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
  unlimited?: boolean;
}

export interface BillingCheckoutSession {
  sessionId: string;
  url: string;
  customerId: string | null;
  subscriptionId: string | null;
  isMock: boolean;
}

export interface BillingPortalSession {
  sessionId: string;
  url: string;
  isMock: boolean;
}

export interface BillingUsageMetrics {
  planTier: PlanTier;
  plan: PlanConfig;
  propertyCount: number;
  propertyLimit: number | null;
  remainingProperties: number | null;
  isUnlimited: boolean;
  isOverLimit: boolean;
}

export interface PlanLimitCheck extends BillingUsageMetrics {
  allowed: boolean;
}

export type SubscriptionRecord = Awaited<ReturnType<typeof prisma.subscription.findFirst>>;

export interface BillingSubscriptionStatus {
  subscription: SubscriptionRecord;
  planTier: PlanTier;
  plan: PlanConfig;
  status: SubscriptionStatus;
  isMock: boolean;
}

export interface BillingWebhookResult {
  received: boolean;
  eventType: string;
  processed: boolean;
  isMock: boolean;
}

interface StripeMutation {
  userId: string;
  stripeCustomerId?: string | null;
  stripeSubId?: string | null;
  stripePriceId?: string | null;
  planTier: PlanTier;
  status: SubscriptionStatus;
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
  trialEnd?: Date | null;
  cancelAt?: Date | null;
  userPlanTier?: PlanTier;
}

interface StripeEventPayload {
  type?: string;
  data?: {
    object?: Record<string, unknown>;
  };
}

const STRIPE_API_BASE = "https://api.stripe.com/v1";
const UNLIMITED_PLAN_LIMIT = Number.MAX_SAFE_INTEGER;

const PRICE_ID_ENV_KEYS = {
  starter: {
    monthly: "STRIPE_PRICE_STARTER_MONTHLY",
    annual: "STRIPE_PRICE_STARTER_ANNUAL",
  },
  host: {
    monthly: "STRIPE_PRICE_HOST_MONTHLY",
    annual: "STRIPE_PRICE_HOST_ANNUAL",
  },
  professional: {
    monthly: "STRIPE_PRICE_PROFESSIONAL_MONTHLY",
    annual: "STRIPE_PRICE_PROFESSIONAL_ANNUAL",
  },
  agency: {
    monthly: "STRIPE_PRICE_AGENCY_MONTHLY",
    annual: "STRIPE_PRICE_AGENCY_ANNUAL",
  },
} as const;

function getConfiguredPriceId(plan: PlanTier, annual: boolean, fallback: string) {
  const priceId = process.env[PRICE_ID_ENV_KEYS[plan][annual ? "annual" : "monthly"]];
  return priceId && priceId.trim().length > 0 ? priceId : fallback;
}

export const STARTER_PLAN: PlanConfig = {
  tier: "starter",
  name: "Starter",
  priceMonthly: 9.9,
  priceAnnual: 99,
  propertyLimit: 2,
  stripePriceIdMonthly: getConfiguredPriceId("starter", false, "price_starter_monthly"),
  stripePriceIdAnnual: getConfiguredPriceId("starter", true, "price_starter_annual"),
  features: [
    "Fino a 2 proprietà",
    "Calendario e disponibilità centralizzati",
    "Messaggi automatici essenziali",
    "Promemoria compliance",
    "Supporto email",
  ],
};

export const HOST_PLAN: PlanConfig = {
  tier: "host",
  name: "Host",
  priceMonthly: 19.9,
  priceAnnual: 199,
  propertyLimit: 5,
  stripePriceIdMonthly: getConfiguredPriceId("host", false, "price_host_monthly"),
  stripePriceIdAnnual: getConfiguredPriceId("host", true, "price_host_annual"),
  features: [
    "Fino a 5 proprietà",
    "Task operativi e pulizie",
    "Comunicazioni automatiche multi-canale",
    "Dashboard ricavi e occupazione",
    "Supporto prioritario",
  ],
  recommended: true,
};

export const PROFESSIONAL_PLAN: PlanConfig = {
  tier: "professional",
  name: "Professional",
  priceMonthly: 39.9,
  priceAnnual: 399,
  propertyLimit: 15,
  stripePriceIdMonthly: getConfiguredPriceId("professional", false, "price_professional_monthly"),
  stripePriceIdAnnual: getConfiguredPriceId("professional", true, "price_professional_annual"),
  features: [
    "Fino a 15 proprietà",
    "Pricing avanzato",
    "Sito prenotazioni dirette",
    "Reportistica portfolio",
    "Accesso API",
  ],
};

export const AGENCY_PLAN: PlanConfig = {
  tier: "agency",
  name: "Agency",
  priceMonthly: 79.9,
  priceAnnual: 799,
  propertyLimit: UNLIMITED_PLAN_LIMIT,
  stripePriceIdMonthly: getConfiguredPriceId("agency", false, "price_agency_monthly"),
  stripePriceIdAnnual: getConfiguredPriceId("agency", true, "price_agency_annual"),
  features: [
    "Proprietà illimitate",
    "White-label e multi-brand",
    "Automazioni avanzate",
    "API completa",
    "Supporto dedicato",
  ],
  unlimited: true,
};

export const PLANS: PlanConfig[] = [
  STARTER_PLAN,
  HOST_PLAN,
  PROFESSIONAL_PLAN,
  AGENCY_PLAN,
];

export const TRIAL_DAYS = 30;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function fromUnixSeconds(value: unknown): Date | null {
  const seconds = asNumber(value);
  return seconds === null ? null : new Date(seconds * 1000);
}

function normalizePlanTier(value: unknown): PlanTier {
  if (value === "host" || value === "professional" || value === "agency") {
    return value;
  }

  return "starter";
}

function normalizeSubscriptionStatus(value: unknown): SubscriptionStatus {
  switch (value) {
    case "active":
    case "trialing":
    case "past_due":
    case "canceled":
    case "unpaid":
      return value;
    case "cancelled":
    case "incomplete_expired":
      return "canceled";
    case "incomplete":
      return "past_due";
    default:
      return "trialing";
  }
}

function getMetadata(record: Record<string, unknown>): Record<string, unknown> {
  return isRecord(record.metadata) ? record.metadata : {};
}

function getPriceIdFromStripeObject(record: Record<string, unknown>): string | null {
  const directPriceId = asString(record.price);
  if (directPriceId) {
    return directPriceId;
  }

  const items = record.items;
  if (isRecord(items) && Array.isArray(items.data)) {
    const firstItem = items.data[0];
    if (isRecord(firstItem)) {
      if (isRecord(firstItem.price)) {
        return asString(firstItem.price.id);
      }

      return asString(firstItem.price);
    }
  }

  const lines = record.lines;
  if (isRecord(lines) && Array.isArray(lines.data)) {
    const firstLine = lines.data[0];
    if (isRecord(firstLine) && isRecord(firstLine.price)) {
      return asString(firstLine.price.id);
    }
  }

  return null;
}

function getPlanByPriceId(priceId: string | null): PlanConfig | null {
  if (!priceId) {
    return null;
  }

  return (
    PLANS.find(
      (plan) => plan.stripePriceIdMonthly === priceId || plan.stripePriceIdAnnual === priceId
    ) ?? null
  );
}

function getPlanTierFromPriceId(priceId: string | null, fallback: PlanTier = "starter"): PlanTier {
  return getPlanByPriceId(priceId)?.tier ?? fallback;
}

function buildMockUrl(url: string, key: string, value: string): string {
  const separator = url.includes("?") ? "&" : "?";
  return `${url}${separator}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
}

function createMockId(prefix: string): string {
  return `${prefix}_mock_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function getFallbackPeriodEnd(): Date {
  const end = new Date();
  end.setDate(end.getDate() + 30);
  return end;
}

export function getPlan(tier: PlanTier): PlanConfig {
  return PLANS.find((plan) => plan.tier === tier) ?? STARTER_PLAN;
}

export function canAddProperty(currentCount: number, tier: PlanTier): boolean {
  const plan = getPlan(tier);
  return plan.unlimited ? true : currentCount < plan.propertyLimit;
}

export function getTrialEndDate(): Date {
  const end = new Date();
  end.setDate(end.getDate() + TRIAL_DAYS);
  return end;
}

export function isTrialExpired(trialEnd: Date | null): boolean {
  if (!trialEnd) {
    return true;
  }

  return new Date() > trialEnd;
}

export function formatPlanPrice(plan: PlanConfig, annual: boolean = false): string {
  const price = annual ? plan.priceAnnual : plan.priceMonthly;
  const period = annual ? "anno" : "mese";
  return `€${price.toFixed(2)}/${period}`;
}

export function getAnnualSavings(plan: PlanConfig): number {
  return plan.priceMonthly * 12 - plan.priceAnnual;
}

export function calculateAgencyBilling(propertyCount: number): {
  amount: number;
  breakdown: string;
} {
  return {
    amount: AGENCY_PLAN.priceMonthly,
    breakdown: `Tariffa flat Agency per ${propertyCount} proprietà gestite`,
  };
}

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

export function handleWebhookEvent(
  eventType: string,
  data: Record<string, unknown>
): { action: string; details: string } {
  void data;

  const handlers: Record<string, string> = {
    "checkout.session.completed": "activate_subscription",
    "invoice.paid": "record_successful_payment",
    "invoice.payment_failed": "mark_past_due",
    "customer.subscription.updated": "update_subscription",
    "customer.subscription.deleted": "cancel_subscription",
  };

  return {
    action: handlers[eventType] ?? "unknown",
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

export class StripeServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.name = "StripeServiceError";
    this.statusCode = statusCode;
  }
}

export class StripeService {
  private readonly secretKey = process.env.STRIPE_SECRET_KEY?.trim() ?? "";
  private readonly webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";
  private readonly apiBase = STRIPE_API_BASE;

  isTestMode(): boolean {
    return this.secretKey.length === 0;
  }

  async createCheckoutSession(
    userId: string,
    priceId: string,
    successUrl: string,
    cancelUrl: string
  ): Promise<BillingCheckoutSession> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new StripeServiceError("Utente non trovato", 404);
    }

    const currentSubscription = await prisma.subscription.findFirst({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });

    if (this.isTestMode()) {
      const sessionId = createMockId("cs");
      return {
        sessionId,
        url: buildMockUrl(successUrl, "mockCheckout", sessionId),
        customerId:
          currentSubscription?.stripeCustomerId ?? `cus_mock_${userId.slice(-8)}`,
        subscriptionId:
          currentSubscription?.stripeSubId ?? `sub_mock_${userId.slice(-8)}`,
        isMock: true,
      };
    }

    const planTier = getPlanTierFromPriceId(priceId, normalizePlanTier(user.planTier));
    const params = new URLSearchParams({
      mode: "subscription",
      "line_items[0][price]": priceId,
      "line_items[0][quantity]": "1",
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: userId,
      "metadata[userId]": userId,
      "metadata[priceId]": priceId,
      "metadata[planTier]": planTier,
      "subscription_data[metadata][userId]": userId,
      "subscription_data[metadata][planTier]": planTier,
      "subscription_data[metadata][priceId]": priceId,
    });

    if (currentSubscription?.stripeCustomerId) {
      params.set("customer", currentSubscription.stripeCustomerId);
    } else {
      params.set("customer_email", user.email);
    }

    const session = await this.stripeRequest("checkout/sessions", {
      method: "POST",
      body: params,
    });

    const sessionId = asString(session.id);
    const url = asString(session.url);
    if (!sessionId || !url) {
      throw new StripeServiceError("Stripe ha restituito una sessione checkout incompleta", 502);
    }

    return {
      sessionId,
      url,
      customerId: asString(session.customer),
      subscriptionId: asString(session.subscription),
      isMock: false,
    };
  }

  async createCustomerPortalSession(
    customerId: string,
    returnUrl: string
  ): Promise<BillingPortalSession> {
    if (this.isTestMode()) {
      const sessionId = createMockId("bps");
      return {
        sessionId,
        url: buildMockUrl(returnUrl, "mockPortal", sessionId),
        isMock: true,
      };
    }

    const params = new URLSearchParams({
      customer: customerId,
      return_url: returnUrl,
    });

    const session = await this.stripeRequest("billing_portal/sessions", {
      method: "POST",
      body: params,
    });

    const sessionId = asString(session.id);
    const url = asString(session.url);
    if (!sessionId || !url) {
      throw new StripeServiceError("Stripe ha restituito una sessione portal incompleta", 502);
    }

    return {
      sessionId,
      url,
      isMock: false,
    };
  }

  async handleWebhookEvent(
    payload: string,
    signature: string
  ): Promise<BillingWebhookResult> {
    if (!payload) {
      throw new StripeServiceError("Payload webhook mancante", 400);
    }

    if (!this.isTestMode()) {
      if (!this.webhookSecret) {
        throw new StripeServiceError("STRIPE_WEBHOOK_SECRET non configurato", 500);
      }

      const isValid = await verifyStripeWebhook(payload, signature, this.webhookSecret);
      if (!isValid) {
        throw new StripeServiceError("Firma webhook Stripe non valida", 400);
      }
    }

    let event: StripeEventPayload;
    try {
      event = JSON.parse(payload) as StripeEventPayload;
    } catch {
      throw new StripeServiceError("Payload webhook non valido", 400);
    }

    const eventType = event.type ?? "unknown";
    const object = isRecord(event.data?.object) ? event.data.object : null;
    if (!object) {
      throw new StripeServiceError("Evento Stripe senza oggetto dati", 400);
    }

    let processed = false;
    switch (eventType) {
      case "checkout.session.completed":
        await this.processCheckoutCompleted(object);
        processed = true;
        break;
      case "customer.subscription.updated":
        await this.processSubscriptionUpdated(object);
        processed = true;
        break;
      case "customer.subscription.deleted":
        await this.processSubscriptionDeleted(object);
        processed = true;
        break;
      case "invoice.payment_failed":
        await this.processInvoicePaymentFailed(object);
        processed = true;
        break;
      case "invoice.paid":
        await this.processInvoicePaid(object);
        processed = true;
        break;
      default:
        processed = false;
    }

    return {
      received: true,
      eventType,
      processed,
      isMock: this.isTestMode(),
    };
  }

  async getSubscriptionStatus(userId: string): Promise<BillingSubscriptionStatus> {
    const [user, subscription] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.subscription.findFirst({
        where: { userId },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    const planTier = normalizePlanTier(subscription?.planTier ?? user?.planTier);
    return {
      subscription,
      planTier,
      plan: getPlan(planTier),
      status: normalizeSubscriptionStatus(subscription?.status),
      isMock: this.isTestMode(),
    };
  }

  async enforcePlanLimits(userId: string): Promise<PlanLimitCheck> {
    const usage = await this.getUsageMetrics(userId);
    return {
      ...usage,
      allowed: !usage.isOverLimit,
    };
  }

  async getUsageMetrics(userId: string): Promise<BillingUsageMetrics> {
    const [status, propertyCount] = await Promise.all([
      this.getSubscriptionStatus(userId),
      prisma.property.count({ where: { userId } }),
    ]);

    const isUnlimited = Boolean(status.plan.unlimited);
    const propertyLimit = isUnlimited ? null : status.plan.propertyLimit;
    const remainingProperties = propertyLimit === null ? null : Math.max(propertyLimit - propertyCount, 0);
    const isOverLimit = propertyLimit === null ? false : propertyCount > propertyLimit;

    return {
      planTier: status.planTier,
      plan: status.plan,
      propertyCount,
      propertyLimit,
      remainingProperties,
      isUnlimited,
      isOverLimit,
    };
  }

  private async stripeRequest(
    path: string,
    init: { method: "GET" | "POST"; body?: URLSearchParams }
  ): Promise<Record<string, unknown>> {
    if (this.isTestMode()) {
      throw new StripeServiceError("Stripe non configurato", 500);
    }

    const response = await fetch(`${this.apiBase}/${path}`, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        ...(init.body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      },
      body: init.body,
    });

    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      const stripeError = isRecord(data.error) ? data.error : null;
      const message =
        asString(stripeError?.message) ??
        asString(data.error) ??
        "Richiesta Stripe fallita";
      throw new StripeServiceError(message, response.status);
    }

    return data;
  }

  private async fetchStripeSubscription(
    stripeSubId: string
  ): Promise<Record<string, unknown> | null> {
    if (this.isTestMode()) {
      return null;
    }

    const query = new URLSearchParams();
    query.append("expand[]", "items.data.price");
    return this.stripeRequest(`subscriptions/${stripeSubId}?${query.toString()}`, {
      method: "GET",
    });
  }

  private async processCheckoutCompleted(session: Record<string, unknown>) {
    const metadata = getMetadata(session);
    const userId = asString(session.client_reference_id) ?? asString(metadata.userId);
    if (!userId) {
      return null;
    }

    const stripeSubId = asString(session.subscription);
    const stripeCustomerId = asString(session.customer);
    const remoteSubscription = stripeSubId
      ? await this.fetchStripeSubscription(stripeSubId)
      : null;
    const remoteMetadata = remoteSubscription ? getMetadata(remoteSubscription) : {};
    const priceId =
      getPriceIdFromStripeObject(remoteSubscription ?? session) ??
      asString(metadata.priceId) ??
      asString(remoteMetadata.priceId);
    const planTier =
      getPlanTierFromPriceId(priceId, normalizePlanTier(metadata.planTier ?? remoteMetadata.planTier));

    await this.persistSubscription({
      userId,
      stripeCustomerId,
      stripeSubId,
      stripePriceId: priceId,
      planTier,
      status: normalizeSubscriptionStatus(remoteSubscription?.status ?? "active"),
      currentPeriodStart: fromUnixSeconds(remoteSubscription?.current_period_start) ?? new Date(),
      currentPeriodEnd: fromUnixSeconds(remoteSubscription?.current_period_end) ?? getFallbackPeriodEnd(),
      trialEnd: fromUnixSeconds(remoteSubscription?.trial_end),
      cancelAt: fromUnixSeconds(remoteSubscription?.cancel_at),
    });

    return null;
  }

  private async processSubscriptionUpdated(subscription: Record<string, unknown>) {
    const metadata = getMetadata(subscription);
    const stripeSubId = asString(subscription.id) ?? asString(subscription.subscription);
    const stripeCustomerId = asString(subscription.customer);
    const existing = await this.findSubscriptionByStripeReference(stripeSubId, stripeCustomerId);
    const userId = asString(metadata.userId) ?? existing?.userId;
    if (!userId) {
      return null;
    }

    const priceId = getPriceIdFromStripeObject(subscription) ?? existing?.stripePriceId ?? null;
    const currentPlanTier = normalizePlanTier(existing?.planTier);
    const planTier = getPlanTierFromPriceId(priceId, normalizePlanTier(metadata.planTier ?? currentPlanTier));
    const status = normalizeSubscriptionStatus(subscription.status);

    await this.persistSubscription({
      userId,
      stripeCustomerId,
      stripeSubId,
      stripePriceId: priceId,
      planTier,
      status,
      currentPeriodStart: fromUnixSeconds(subscription.current_period_start) ?? existing?.currentPeriodStart ?? null,
      currentPeriodEnd: fromUnixSeconds(subscription.current_period_end) ?? existing?.currentPeriodEnd ?? null,
      trialEnd: fromUnixSeconds(subscription.trial_end) ?? existing?.trialEnd ?? null,
      cancelAt: fromUnixSeconds(subscription.cancel_at) ?? existing?.cancelAt ?? null,
      userPlanTier: status === "canceled" ? "starter" : planTier,
    });

    return null;
  }

  private async processSubscriptionDeleted(subscription: Record<string, unknown>) {
    const metadata = getMetadata(subscription);
    const stripeSubId = asString(subscription.id) ?? asString(subscription.subscription);
    const stripeCustomerId = asString(subscription.customer);
    const existing = await this.findSubscriptionByStripeReference(stripeSubId, stripeCustomerId);
    const userId = asString(metadata.userId) ?? existing?.userId;
    if (!userId) {
      return null;
    }

    await this.persistSubscription({
      userId,
      stripeCustomerId,
      stripeSubId,
      stripePriceId: getPriceIdFromStripeObject(subscription) ?? existing?.stripePriceId ?? null,
      planTier: "starter",
      status: "canceled",
      currentPeriodStart: existing?.currentPeriodStart ?? null,
      currentPeriodEnd: fromUnixSeconds(subscription.current_period_end) ?? existing?.currentPeriodEnd ?? null,
      trialEnd: existing?.trialEnd ?? null,
      cancelAt: fromUnixSeconds(subscription.cancel_at) ?? new Date(),
      userPlanTier: "starter",
    });

    return null;
  }

  private async processInvoicePaymentFailed(invoice: Record<string, unknown>) {
    const stripeSubId = asString(invoice.subscription);
    const stripeCustomerId = asString(invoice.customer);
    const existing = await this.findSubscriptionByStripeReference(stripeSubId, stripeCustomerId);
    if (!existing) {
      return null;
    }

    await this.persistSubscription({
      userId: existing.userId,
      stripeCustomerId: stripeCustomerId ?? existing.stripeCustomerId,
      stripeSubId: stripeSubId ?? existing.stripeSubId,
      stripePriceId: getPriceIdFromStripeObject(invoice) ?? existing.stripePriceId,
      planTier: normalizePlanTier(existing.planTier),
      status: "past_due",
      currentPeriodStart: existing.currentPeriodStart,
      currentPeriodEnd: existing.currentPeriodEnd,
      trialEnd: existing.trialEnd,
      cancelAt: existing.cancelAt,
      userPlanTier: normalizePlanTier(existing.planTier),
    });

    return null;
  }

  private async processInvoicePaid(invoice: Record<string, unknown>) {
    const stripeSubId = asString(invoice.subscription);
    const stripeCustomerId = asString(invoice.customer);
    const existing = await this.findSubscriptionByStripeReference(stripeSubId, stripeCustomerId);
    if (!existing) {
      return null;
    }

    await this.persistSubscription({
      userId: existing.userId,
      stripeCustomerId: stripeCustomerId ?? existing.stripeCustomerId,
      stripeSubId: stripeSubId ?? existing.stripeSubId,
      stripePriceId: getPriceIdFromStripeObject(invoice) ?? existing.stripePriceId,
      planTier: normalizePlanTier(existing.planTier),
      status: "active",
      currentPeriodStart: existing.currentPeriodStart,
      currentPeriodEnd: existing.currentPeriodEnd,
      trialEnd: existing.trialEnd,
      cancelAt: existing.cancelAt,
      userPlanTier: normalizePlanTier(existing.planTier),
    });

    return null;
  }

  private async persistSubscription(mutation: StripeMutation) {
    const existing = await prisma.subscription.findFirst({
      where: { userId: mutation.userId },
      orderBy: { updatedAt: "desc" },
    });
    const plan = getPlan(mutation.planTier);
    const data = {
      stripeCustomerId: mutation.stripeCustomerId ?? existing?.stripeCustomerId ?? null,
      stripeSubId: mutation.stripeSubId ?? existing?.stripeSubId ?? null,
      stripePriceId: mutation.stripePriceId ?? existing?.stripePriceId ?? null,
      planTier: mutation.planTier,
      status: mutation.status,
      currentPeriodStart: mutation.currentPeriodStart ?? existing?.currentPeriodStart ?? null,
      currentPeriodEnd: mutation.currentPeriodEnd ?? existing?.currentPeriodEnd ?? null,
      trialEnd: mutation.trialEnd ?? existing?.trialEnd ?? null,
      cancelAt: mutation.cancelAt ?? existing?.cancelAt ?? null,
      propertyLimit: plan.propertyLimit,
    };

    const subscription = existing
      ? await prisma.subscription.update({
          where: { id: existing.id },
          data,
        })
      : await prisma.subscription.create({
          data: {
            userId: mutation.userId,
            ...data,
          },
        });

    await prisma.user.update({
      where: { id: mutation.userId },
      data: {
        planTier: mutation.userPlanTier ?? mutation.planTier,
        subscriptionId: mutation.stripeSubId ?? subscription.id,
      },
    });

    return subscription;
  }

  private async findSubscriptionByStripeReference(
    stripeSubId: string | null,
    stripeCustomerId: string | null
  ) {
    const references: Array<{ stripeSubId: string } | { stripeCustomerId: string }> = [];

    if (stripeSubId) {
      references.push({ stripeSubId });
    }

    if (stripeCustomerId) {
      references.push({ stripeCustomerId });
    }

    if (references.length === 0) {
      return null;
    }

    return prisma.subscription.findFirst({
      where: { OR: references },
      orderBy: { updatedAt: "desc" },
    });
  }
}

export const stripeService = new StripeService();
