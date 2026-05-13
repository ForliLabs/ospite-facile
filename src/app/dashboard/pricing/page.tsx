import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_PRICING_RULES,
  ROMAGNA_EVENTS,
  generatePricingSuggestions,
  type LocalEventData,
  type PricingConditions,
  type PricingRuleConfig,
} from "@/lib/pricing-engine";
import { LazyPricingWorkbench } from "./pricing-workbench-lazy";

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

export default async function PricingPage() {
  const session = await requireAuth();
  const [properties, dbEvents] = await Promise.all([
    prisma.property.findMany({
      where: { userId: session.userId },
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
  const propertyIds = properties.map((property) => property.id);
  const existingSuggestions = propertyIds.length
    ? await prisma.pricingSuggestion.findMany({
        where: {
          propertyId: { in: propertyIds },
          status: { in: ["pending", "applied", "dismissed"] },
        },
        orderBy: [{ propertyId: "asc" }, { date: "asc" }],
      })
    : [];
  const suggestionsByProperty = existingSuggestions.reduce((map, suggestion) => {
    const bucket = map.get(suggestion.propertyId) ?? [];
    bucket.push(suggestion);
    map.set(suggestion.propertyId, bucket);
    return map;
  }, new Map<string, typeof existingSuggestions>());
  const highlightedEvents = events
    .filter((event) => event.endDate >= new Date().toISOString().slice(0, 10))
    .slice(0, 4)
    .map((event) => ({
      name: event.name,
      category: event.category,
      location: event.location,
      startDate: event.startDate,
      endDate: event.endDate,
      priceImpact: event.priceImpact,
    }));

  const hydratedProperties = await Promise.all(
    properties.map(async (property) => {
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

      const cityEvents = getRelevantEvents(property.city, events);
      const relevantEvents = cityEvents.slice(0, 3);
      let suggestions = suggestionsByProperty.get(property.id) ?? [];

      if (suggestions.length === 0) {
        const generated = generatePricingSuggestions(
          property.nightlyRate,
          14,
          rules,
          cityEvents
        );

        suggestions = await prisma.$transaction(
          generated.map((suggestion) =>
            prisma.pricingSuggestion.create({
              data: {
                propertyId: property.id,
                date: suggestion.date,
                currentRate: suggestion.baseRate,
                suggestedRate: suggestion.suggestedRate,
                reason: suggestion.reason,
                confidence: suggestion.confidence,
              },
            })
          )
        );
      }

      return {
        id: property.id,
        name: property.name,
        city: property.city,
        nightlyRate: property.nightlyRate,
        weekendRate: property.weekendRate,
        minNights: property.minNights,
        relevantEvents: relevantEvents.map((event) => event.name),
        rules: rules.map((rule) => ({
          name: rule.name,
          description: describeConditions(rule.conditions),
          adjustmentLabel: formatAdjustment(rule),
        })),
        suggestions: suggestions.slice(0, 14).map((suggestion) => ({
          id: suggestion.id,
          date: suggestion.date,
          currentRate: suggestion.currentRate,
          suggestedRate: suggestion.suggestedRate,
          reason: suggestion.reason,
          confidence: suggestion.confidence,
          status: suggestion.status,
        })),
      };
    })
  );

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Feature 8 · Dynamic pricing engine
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Prezzi dinamici</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Regole, suggerimenti tariffari sui prossimi 14 giorni ed eventi locali che influenzano la domanda, con azioni applicabili direttamente dal workspace.
        </p>
      </section>

      <LazyPricingWorkbench highlightedEvents={highlightedEvents} initialProperties={hydratedProperties} />
    </div>
  );
}
