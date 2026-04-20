import { prisma } from "@/lib/prisma";
import {
  generatePricingSuggestions,
  type PricingRuleConfig,
} from "@/lib/pricing-engine";

function parseConditions(value: string): PricingRuleConfig["conditions"] {
  try {
    return JSON.parse(value || "{}");
  } catch {
    return {};
  }
}

export async function GET(request: Request) {
  try {
    const propertyId = new URL(request.url).searchParams.get("propertyId");
    if (!propertyId) {
      return Response.json({ error: "propertyId obbligatorio" }, { status: 400 });
    }

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        pricingRules: {
          where: { isActive: true },
          orderBy: { priority: "asc" },
        },
      },
    });

    if (!property) {
      return Response.json({ error: "Proprietà non trovata" }, { status: 404 });
    }

    const rules: PricingRuleConfig[] = property.pricingRules.map((rule) => ({
      type: rule.type as PricingRuleConfig["type"],
      name: rule.name,
      adjustment: rule.adjustment,
      isPercent: rule.isPercent,
      conditions: parseConditions(rule.conditions),
      priority: rule.priority,
    }));

    let suggestions = await prisma.pricingSuggestion.findMany({
      where: { propertyId, status: "pending" },
      orderBy: { date: "asc" },
    });

    if (suggestions.length === 0) {
      const generated = rules.length
        ? generatePricingSuggestions(property.nightlyRate, 30, rules)
        : generatePricingSuggestions(property.nightlyRate);

      await prisma.pricingSuggestion.deleteMany({
        where: { propertyId, status: "pending" },
      });

      suggestions = await prisma.$transaction(
        generated.map((suggestion) =>
          prisma.pricingSuggestion.create({
            data: {
              propertyId,
              date: suggestion.date,
              currentRate: property.nightlyRate,
              suggestedRate: suggestion.suggestedRate,
              reason: suggestion.reason,
              confidence: suggestion.confidence,
            },
          })
        )
      );
    }

    return Response.json({ property, rules: property.pricingRules, suggestions });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { suggestionId } = await request.json();

    if (!suggestionId) {
      return Response.json({ error: "suggestionId obbligatorio" }, { status: 400 });
    }

    const suggestion = await prisma.pricingSuggestion.findUnique({
      where: { id: suggestionId },
    });

    if (!suggestion) {
      return Response.json({ error: "Suggerimento non trovato" }, { status: 404 });
    }

    const [, updatedSuggestion] = await prisma.$transaction([
      prisma.property.update({
        where: { id: suggestion.propertyId },
        data: { nightlyRate: suggestion.suggestedRate },
      }),
      prisma.pricingSuggestion.update({
        where: { id: suggestionId },
        data: { status: "applied" },
      }),
    ]);

    return Response.json(updatedSuggestion);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
