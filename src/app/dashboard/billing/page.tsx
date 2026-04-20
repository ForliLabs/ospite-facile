import Link from "next/link";
import { formatCurrency, formatDate } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import {
  PLANS,
  formatPlanPrice,
  getAnnualSavings,
  getPlan,
  getStatusBadgeColor,
  getStatusLabel,
  type PlanTier,
  type SubscriptionStatus,
} from "@/lib/stripe-billing";

const visiblePlans = PLANS.filter((plan) =>
  ["starter", "host", "professional"].includes(plan.tier)
);

const planSummaries: Record<PlanTier, string> = {
  starter: "Perfetto per chi gestisce poche unità e vuole automatizzare le attività essenziali.",
  host: "Il piano più scelto per coordinare più proprietà, team operativi e messaggi automatici.",
  professional:
    "Pensato per portfolio strutturati che vogliono pricing evoluto, sito diretto e reportistica.",
  agency: "Gestione white-label per agenzie con portfolio esteso.",
};

function getInvoiceLabel(tier: PlanTier) {
  const labels: Record<PlanTier, string> = {
    starter: "Piano base operativo",
    host: "Upgrade portfolio in crescita",
    professional: "Suite completa ricavi & brand",
    agency: "Gestione multi-brand avanzata",
  };

  return labels[tier];
}

function getTierButtonLabel(currentTier: PlanTier, tier: PlanTier) {
  if (currentTier === tier) {
    return "Piano attivo";
  }

  return visiblePlans.findIndex((plan) => plan.tier === tier) > visiblePlans.findIndex((plan) => plan.tier === currentTier)
    ? "Passa a questo piano"
    : "Valuta downgrade";
}

function formatDateTime(value: Date | null) {
  if (!value) {
    return "Non disponibile";
  }

  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

export default async function BillingPage() {
  const [subscription, owner, propertyCount] = await Promise.all([
    prisma.subscription.findFirst({
      include: {
        user: true,
        invoices: {
          orderBy: { createdAt: "desc" },
          take: 3,
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.user.findFirst({
      where: { role: "owner" },
      orderBy: { createdAt: "asc" },
    }),
    prisma.property.count(),
  ]);

  const activeTier = (subscription?.planTier ?? owner?.planTier ?? "starter") as PlanTier;
  const currentPlan = getPlan(activeTier);
  const subscriptionStatus = (subscription?.status ?? "trialing") as SubscriptionStatus;
  const trialEnd = subscription?.trialEnd ?? owner?.trialEndsAt ?? null;
  const periodEnd = subscription?.currentPeriodEnd ?? trialEnd;
  const mockInvoices = visiblePlans.map((plan) => ({
    id: `mock-${plan.tier}`,
    tier: plan.tier,
    amount: plan.priceMonthly,
    createdAt: subscription?.updatedAt ?? new Date(),
    status: plan.tier === activeTier ? getStatusLabel(subscriptionStatus) : "Disponibile",
  }));

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Feature 7 · Stripe subscription billing
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Abbonamento e fatturazione</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Monitora il piano attivo, la prova gratuita, i limiti per proprietà e le opzioni di upgrade del tuo account Ospite Facile.
        </p>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Piano corrente</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">{currentPlan.name}</h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-500">{planSummaries[currentPlan.tier]}</p>
            </div>
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusBadgeColor(subscriptionStatus)}`}
            >
              {getStatusLabel(subscriptionStatus)}
            </span>
          </div>

          <dl className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-xs uppercase tracking-wide text-slate-400">Canone</dt>
              <dd className="mt-2 text-lg font-semibold text-slate-900">{formatPlanPrice(currentPlan)}</dd>
              <p className="mt-1 text-sm text-slate-500">Annuale: {formatPlanPrice(currentPlan, true)}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-xs uppercase tracking-wide text-slate-400">Proprietà incluse</dt>
              <dd className="mt-2 text-lg font-semibold text-slate-900">
                {propertyCount}/{currentPlan.propertyLimit}
              </dd>
              <p className="mt-1 text-sm text-slate-500">Capienza operativa del piano attuale</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-xs uppercase tracking-wide text-slate-400">Prossima scadenza</dt>
              <dd className="mt-2 text-lg font-semibold text-slate-900">
                {periodEnd ? formatDate(periodEnd.toISOString()) : "Da definire"}
              </dd>
              <p className="mt-1 text-sm text-slate-500">
                {trialEnd ? `Prova fino al ${formatDate(trialEnd.toISOString())}` : "Nessuna prova attiva"}
              </p>
            </div>
          </dl>

          <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-slate-600">
            <p className="font-semibold text-slate-900">Info prova e stato sottoscrizione</p>
            <p className="mt-2">
              {trialEnd
                ? `La prova termina il ${formatDate(trialEnd.toISOString())}. Dopo questa data il piano ${currentPlan.name} sarà fatturato automaticamente.`
                : "L'account è già in un ciclo ricorrente o in attesa di configurazione Stripe."}
            </p>
            <p className="mt-2 text-slate-500">
              Ultimo aggiornamento abbonamento: {formatDateTime(subscription?.updatedAt ?? null)}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Gestisci abbonamento</h2>
          <div className="mt-4 space-y-3 text-sm text-slate-600">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-medium text-slate-900">Email fatturazione</p>
              <p className="mt-2">{owner?.email ?? "demo@ospitefacile.it"}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-medium text-slate-900">Metodo di pagamento</p>
              <p className="mt-2">Carta business ·•••• 4242</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-medium text-slate-900">Risparmio annuale</p>
              <p className="mt-2">{formatCurrency(getAnnualSavings(currentPlan))} rispetto al mensile</p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button className="rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700">
              Aggiorna pagamento
            </button>
            <button className="rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
              Scarica fatture
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            Area gestione pronta per collegamento al portale Stripe Customer Portal.
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Confronto piani</h2>
            <p className="text-sm text-slate-500">
              Tre fasce pensate per accompagnare la crescita del tuo portfolio in Romagna.
            </p>
          </div>
          <p className="text-sm text-slate-500">Upgrade immediato con billing annuale o mensile</p>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-3">
          {visiblePlans.map((plan) => {
            const isCurrent = plan.tier === activeTier;

            return (
              <article
                key={plan.tier}
                className={`flex h-full flex-col rounded-3xl border p-6 ${
                  isCurrent
                    ? "border-indigo-200 bg-indigo-50/70 shadow-sm"
                    : "border-slate-100 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
                      {plan.name}
                    </p>
                    <h3 className="mt-2 text-2xl font-semibold text-slate-900">€{plan.priceMonthly}</h3>
                    <p className="text-sm text-slate-500">al mese · {plan.propertyLimit} proprietà incluse</p>
                  </div>
                  {plan.recommended ? (
                    <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
                      Più scelto
                    </span>
                  ) : null}
                </div>

                <p className="mt-4 text-sm text-slate-600">{planSummaries[plan.tier]}</p>
                <ul className="mt-4 space-y-2 text-sm text-slate-600">
                  {plan.features.slice(0, 5).map((feature) => (
                    <li key={feature} className="rounded-xl bg-white/80 px-3 py-2">
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="mt-6 rounded-2xl bg-slate-950 px-4 py-4 text-sm text-white">
                  <p className="font-semibold">Billing annuale</p>
                  <p className="mt-2">{formatPlanPrice(plan, true)}</p>
                  <p className="mt-1 text-slate-300">Risparmi {formatCurrency(getAnnualSavings(plan))} l&apos;anno</p>
                </div>

                <Link
                  href={`/dashboard/billing?plan=${plan.tier}`}
                  className={`mt-6 inline-flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                    isCurrent
                      ? "bg-white text-indigo-700 ring-1 ring-indigo-100 hover:bg-indigo-50"
                      : "bg-indigo-600 text-white hover:bg-indigo-700"
                  }`}
                >
                  {getTierButtonLabel(activeTier, plan.tier)}
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Fatture e upgrade simulati</h2>
            <p className="text-sm text-slate-500">
              Anteprima dello storico fatture: per ora il pannello mostra voci mock legate ai piani disponibili.
            </p>
          </div>
          <p className="text-sm text-slate-500">Aggiornamento Stripe live in arrivo</p>
        </div>

        <div className="mt-6 space-y-3">
          {(subscription?.invoices.length ? subscription.invoices : mockInvoices).map((invoice) => {
            const amount = "amount" in invoice ? invoice.amount : currentPlan.priceMonthly;
            const createdAt = invoice.createdAt;

            return (
              <div
                key={invoice.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    {"tier" in invoice ? getInvoiceLabel(invoice.tier) : `Fattura ${invoice.id.slice(-6).toUpperCase()}`}
                  </p>
                  <p className="text-sm text-slate-500">{formatDate(createdAt.toISOString())}</p>
                </div>
                <div className="text-sm text-slate-600 sm:text-right">
                  <p className="font-semibold text-slate-900">{formatCurrency(amount)}</p>
                  <p>{invoice.status}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
