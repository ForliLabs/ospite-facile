import { formatCurrency, formatDate } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import {
  PLANS,
  formatPlanPrice,
  getAnnualSavings,
  getPlan,
  getStatusBadgeColor,
  getStatusLabel,
  stripeService,
  type PlanTier,
  type SubscriptionStatus,
} from "@/lib/stripe-billing";
import {
  BillingCheckoutButton,
  BillingPortalButton,
  type BillingPlanTier,
} from "./billing-action-buttons";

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

function getTierButtonLabel(currentTier: PlanTier, tier: PlanTier) {
  if (currentTier === tier) {
    return "Piano attivo";
  }

  return visiblePlans.findIndex((plan) => plan.tier === tier) >
    visiblePlans.findIndex((plan) => plan.tier === currentTier)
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

function readParam(
  searchParams: Record<string, string | string[] | undefined>,
  key: string
) {
  const value = searchParams[key];
  return Array.isArray(value) ? value[0] : value;
}

interface BillingPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function BillingPage({ searchParams }: BillingPageProps) {
  const [params, subscription, owner, propertyCount] = await Promise.all([
    searchParams,
    prisma.subscription.findFirst({
      include: {
        user: true,
        invoices: {
          orderBy: { createdAt: "desc" },
          take: 6,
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
  const isMockBilling = stripeService.isTestMode();
  const latestInvoiceLink =
    subscription?.invoices.find((invoice) => invoice.pdfUrl || invoice.hostedUrl)?.pdfUrl ??
    subscription?.invoices.find((invoice) => invoice.pdfUrl || invoice.hostedUrl)?.hostedUrl ??
    null;
  const success = readParam(params, "success") === "true";
  const canceled = readParam(params, "canceled") === "true";
  const mockCheckout = Boolean(readParam(params, "mockCheckout"));
  const mockPortal = Boolean(readParam(params, "mockPortal"));
  const requestedPlan = readParam(params, "plan");
  const annualRequested = readParam(params, "annual") === "true";

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Feature 7 · Stripe subscription billing
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Abbonamento e fatturazione</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Monitora il piano attivo, la prova gratuita, i limiti per proprietà e apri checkout o customer portal senza uscire dal dashboard.
        </p>
      </section>

      {success || canceled || mockCheckout || mockPortal ? (
        <section
          className={`rounded-3xl border p-5 text-sm shadow-sm ${
            canceled
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          <p className="font-semibold">
            {canceled ? "Checkout annullato" : "Billing aggiornato"}
          </p>
          <p className="mt-2">
            {canceled
              ? "Nessuna modifica è stata applicata. Puoi riprendere il checkout quando vuoi."
              : mockCheckout || mockPortal
                ? "Sei tornato da un flusso demo: il reindirizzamento è reale, ma Stripe non è configurato in questo ambiente."
                : "Il checkout o il portale Stripe hanno completato il reindirizzamento. Se hai cambiato piano, lo stato sarà sincronizzato via webhook."}
          </p>
          {requestedPlan ? (
            <p className="mt-2 text-xs text-current/80">
              Piano richiesto: <strong>{requestedPlan}</strong>{annualRequested ? " · annuale" : " · mensile"}
            </p>
          ) : null}
        </section>
      ) : null}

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
                : "L'account è già in un ciclo ricorrente o in attesa della sincronizzazione Stripe."}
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
              <p className="mt-2">
                {isMockBilling
                  ? "Modalità demo: Stripe non configurato in questo ambiente."
                  : "Gestibile dal portale Stripe Customer Portal."}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-medium text-slate-900">Risparmio annuale</p>
              <p className="mt-2">{formatCurrency(getAnnualSavings(currentPlan))} rispetto al mensile</p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <BillingPortalButton className="rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700">
              Aggiorna pagamento
            </BillingPortalButton>
            {latestInvoiceLink ? (
              <a
                href={latestInvoiceLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Scarica ultima fattura
              </a>
            ) : (
              <a
                href="#invoice-history"
                className="inline-flex items-center justify-center rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Vai allo storico fatture
              </a>
            )}
          </div>
          <p className="mt-3 text-xs text-slate-400">
            {isMockBilling
              ? "Checkout e customer portal funzionano in modalità demo con reindirizzamento di test."
              : "Usa il customer portal per aggiornare carta, fatture e dettagli di sottoscrizione."}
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
          <p className="text-sm text-slate-500">Checkout mensile o annuale attivabile direttamente da qui</p>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-3">
          {visiblePlans.map((plan) => {
            const isCurrent = plan.tier === activeTier;

            return (
              <article
                key={plan.tier}
                className={`flex h-full flex-col rounded-3xl border p-6 ${
                  isCurrent ? "border-indigo-200 bg-indigo-50/70 shadow-sm" : "border-slate-100 bg-white"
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

                <div className="mt-6 grid gap-2">
                  {isCurrent ? (
                    <div className="inline-flex items-center justify-center rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-indigo-700 ring-1 ring-indigo-100">
                      {getTierButtonLabel(activeTier, plan.tier)}
                    </div>
                  ) : (
                    <>
                      <BillingCheckoutButton
                        planTier={plan.tier as BillingPlanTier}
                        annual={false}
                        className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                      >
                        {getTierButtonLabel(activeTier, plan.tier)} · mensile
                      </BillingCheckoutButton>
                      <BillingCheckoutButton
                        planTier={plan.tier as BillingPlanTier}
                        annual
                        className="inline-flex items-center justify-center rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        Attiva annuale · {formatCurrency(getAnnualSavings(plan))} di risparmio
                      </BillingCheckoutButton>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="invoice-history" className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Fatture e storico sottoscrizione</h2>
            <p className="text-sm text-slate-500">
              Elenco reale delle fatture registrate per l&apos;abbonamento corrente.
            </p>
          </div>
          <p className="text-sm text-slate-500">
            {isMockBilling ? "Ambiente demo" : "Dati live / sincronizzati da Stripe"}
          </p>
        </div>

        {subscription?.invoices.length ? (
          <div className="mt-6 space-y-3">
            {subscription.invoices.map((invoice) => (
              <div
                key={invoice.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-slate-900">
                    Fattura {invoice.id.slice(-6).toUpperCase()}
                  </p>
                  <p className="text-sm text-slate-500">{formatDate(invoice.createdAt.toISOString())}</p>
                </div>
                <div className="flex flex-col gap-2 text-sm text-slate-600 sm:items-end">
                  <div>
                    <p className="font-semibold text-slate-900">{formatCurrency(invoice.amount)}</p>
                    <p>{invoice.status}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    {invoice.hostedUrl ? (
                      <a
                        href={invoice.hostedUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        Apri fattura
                      </a>
                    ) : null}
                    {invoice.pdfUrl ? (
                      <a
                        href={invoice.pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                      >
                        PDF
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center">
            <span className="text-4xl">🧾</span>
            <h3 className="mt-3 text-lg font-semibold text-slate-900">Nessuna fattura disponibile</h3>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500">
              Non ci sono ancora documenti emessi per questo account. Puoi comunque usare checkout e customer portal per aggiornare il piano o il metodo di pagamento.
            </p>
            <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
              <BillingPortalButton className="rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700">
                Apri customer portal
              </BillingPortalButton>
              {visiblePlans.find((plan) => plan.tier !== activeTier) ? (
                <BillingCheckoutButton
                  planTier={(visiblePlans.find((plan) => plan.tier !== activeTier)?.tier ?? "host") as BillingPlanTier}
                  annual={false}
                  className="inline-flex items-center justify-center rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Avvia un upgrade
                </BillingCheckoutButton>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
