import { formatCurrency, formatDate } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_PRICING_RULES,
  ROMAGNA_EVENTS,
  generatePricingSuggestions,
  type LocalEventData,
  type PricingConditions,
  type PricingRuleConfig,
} from "@/lib/pricing-engine";

function parseConditions(value: string): PricingConditions {
  try {
    const parsed = JSON.parse(value || "{}");
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function describeConditions(conditions: PricingConditions) {
  if (conditions.daysOfWeek?.length) {
    return `Giorni attivi: ${conditions.daysOfWeek.join(", ")}`;
  }

  if (conditions.dateRange) {
    return `Periodo ${conditions.dateRange.start} → ${conditions.dateRange.end}`;
  }

  if (conditions.daysBeforeCheckIn) {
    const min = conditions.daysBeforeCheckIn.min ?? 0;
    const max = conditions.daysBeforeCheckIn.max;
    return max !== undefined
      ? `Lead time ${min}-${max} giorni`
      : `Lead time minimo ${min} giorni`;
  }

  if (conditions.eventName) {
    return `Evento: ${conditions.eventName}`;
  }

  return "Applicazione generale";
}

function formatAdjustment(rule: Pick<PricingRuleConfig, "adjustment" | "isPercent">) {
  const sign = rule.adjustment > 0 ? "+" : "";
  return `${sign}${rule.adjustment}${rule.isPercent ? "%" : "€"}`;
}

function getRelevantEvents(city: string, events: LocalEventData[]) {
  const normalizedCity = city.toLowerCase();
  return events.filter((event) => {
    const location = event.location.toLowerCase();
    return (
      location.includes(normalizedCity) ||
      location.includes("romagn") ||
      location.includes("forlì-cesena")
    );
  });
}

function getDeltaColor(baseRate: number, suggestedRate: number) {
  if (suggestedRate > baseRate) return "bg-emerald-50 text-emerald-700";
  if (suggestedRate < baseRate) return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600";
}

export default async function PricingPage() {
  const [properties, dbEvents] = await Promise.all([
    prisma.property.findMany({
      include: {
        pricingRules: {
          where: { isActive: true },
          orderBy: { priority: "asc" },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.localEvent.findMany({
      orderBy: { startDate: "asc" },
    }),
  ]);

  const events = dbEvents.length ? dbEvents : ROMAGNA_EVENTS;
  const highlightedEvents = events
    .filter((event) => event.endDate >= new Date().toISOString().slice(0, 10))
    .slice(0, 4);

  const propertyPricing = properties.map((property) => {
    const rules: PricingRuleConfig[] = property.pricingRules.length
      ? property.pricingRules.map((rule) => ({
          type: rule.type as PricingRuleConfig["type"],
          name: rule.name,
          adjustment: rule.adjustment,
          isPercent: rule.isPercent,
          conditions: parseConditions(rule.conditions),
          priority: rule.priority,
        }))
      : DEFAULT_PRICING_RULES;

    return {
      property,
      rules,
      suggestions: generatePricingSuggestions(
        property.nightlyRate,
        14,
        rules,
        getRelevantEvents(property.city, events)
      ),
      relevantEvents: getRelevantEvents(property.city, events).slice(0, 3),
    };
  });

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Feature 8 · Dynamic pricing engine
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Prezzi dinamici</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Regole, suggerimenti tariffari sui prossimi 14 giorni ed eventi locali che influenzano la domanda per ogni proprietà.
        </p>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Driver di domanda locali</h2>
            <p className="text-sm text-slate-500">
              Eventi in Romagna che meritano attenzione nei prossimi cicli tariffari.
            </p>
          </div>
          <p className="text-sm text-slate-500">Catalogo eventi: {events.length} elementi</p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {highlightedEvents.map((event) => (
            <article key={`${event.name}-${event.startDate}`} className="rounded-2xl border border-slate-100 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
                {event.category}
              </p>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">{event.name}</h3>
              <p className="mt-2 text-sm text-slate-500">{event.location}</p>
              <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <p>
                  {formatDate(event.startDate)} → {formatDate(event.endDate)}
                </p>
                <p className="mt-2 font-semibold text-emerald-600">Impatto suggerito: +{event.priceImpact}%</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        {propertyPricing.map(({ property, rules, suggestions, relevantEvents }) => (
          <article key={property.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{property.city}</p>
                <h2 className="mt-2 text-2xl font-semibold text-slate-900">{property.name}</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Tariffa base {formatCurrency(property.nightlyRate)} · weekend {formatCurrency(property.weekendRate)} · soggiorno minimo {property.minNights} notti
                </p>
              </div>
              <div className="rounded-2xl bg-indigo-50 px-4 py-4 text-sm text-indigo-700">
                <p className="font-semibold">Eventi che incidono sulla proprietà</p>
                <p className="mt-2">{relevantEvents.length ? relevantEvents.map((event) => event.name).join(" · ") : "Nessun evento diretto nei prossimi cicli"}</p>
              </div>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Regole attive</h3>
                <div className="mt-4 space-y-3">
                  {rules.map((rule) => (
                    <div key={`${property.id}-${rule.name}-${rule.priority}`} className="rounded-2xl border border-slate-100 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-slate-900">{rule.name}</p>
                          <p className="text-sm text-slate-500">{describeConditions(rule.conditions)}</p>
                        </div>
                        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                          {formatAdjustment(rule)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-slate-900">Calendario suggerimenti · prossimi 14 giorni</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {suggestions.map((suggestion) => (
                    <div key={`${property.id}-${suggestion.date}`} className="rounded-2xl border border-slate-100 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium text-slate-900">{formatDate(suggestion.date)}</p>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getDeltaColor(suggestion.baseRate, suggestion.suggestedRate)}`}>
                          {suggestion.suggestedRate > suggestion.baseRate
                            ? "Aumento"
                            : suggestion.suggestedRate < suggestion.baseRate
                              ? "Sconto"
                              : "Base"}
                        </span>
                      </div>
                      <p className="mt-3 text-sm text-slate-500">Tariffa attuale {formatCurrency(suggestion.baseRate)}</p>
                      <p className="mt-1 text-xl font-semibold text-slate-900">
                        {formatCurrency(suggestion.suggestedRate)}
                      </p>
                      <p className="mt-3 text-xs leading-5 text-slate-500">{suggestion.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
