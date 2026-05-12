import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { generatePricingSuggestions, type PricingRuleConfig } from "@/lib/pricing-engine";
import { jsonError, requireApiSession } from "@/lib/api-auth";
import { pricingSuggestionActionSchema, validate } from "@/lib/validation";

function parseConditions(value: string): PricingRuleConfig["conditions"] {
  try {
    return JSON.parse(value || "{}");
  } catch {
    return {};
  }
}

async function ensureSuggestions(propertyId: string, nightlyRate: number, rules: PricingRuleConfig[]) {
  let suggestions = await prisma.pricingSuggestion.findMany({
    where: { propertyId, status: { in: ["pending", "applied", "dismissed"] } },
    orderBy: { date: "asc" },
  });

  if (suggestions.length === 0) {
    const generated = rules.length
      ? generatePricingSuggestions(nightlyRate, 30, rules)
      : generatePricingSuggestions(nightlyRate);

    suggestions = await prisma.$transaction(
      generated.map((suggestion) =>
        prisma.pricingSuggestion.create({
          data: {
            propertyId,
            date: suggestion.date,
            currentRate: nightlyRate,
            suggestedRate: suggestion.suggestedRate,
            reason: suggestion.reason,
            confidence: suggestion.confidence,
          },
        })
      )
    );
  }

  return suggestions;
}

export async function GET(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  try {
    const propertyId = new URL(request.url).searchParams.get("propertyId");
    if (!propertyId) {
      return jsonError("propertyId obbligatorio", 400);
    }

    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId: auth.session.userId },
      include: {
        pricingRules: {
          where: { isActive: true },
          orderBy: { priority: "asc" },
        },
      },
    });

    if (!property) {
      return jsonError("Proprietà non trovata", 404);
    }

    const rules: PricingRuleConfig[] = property.pricingRules.map((rule) => ({
      type: rule.type as PricingRuleConfig["type"],
      name: rule.name,
      adjustment: rule.adjustment,
      isPercent: rule.isPercent,
      conditions: parseConditions(rule.conditions),
      priority: rule.priority,
    }));

    const suggestions = await ensureSuggestions(propertyId, property.nightlyRate, rules);

    return Response.json({ property, rules: property.pricingRules, suggestions });
  } catch {
    return jsonError("Errore interno", 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiSession(["owner", "manager"]);
  if (auth instanceof Response) {
    return auth;
  }

  try {
    const body = await request.json();
    const validation = validate(pricingSuggestionActionSchema, body);
    if (!validation.success) {
      return jsonError(validation.errors.join(", "), 400);
    }

    const action = validation.data.action === "dismiss" ? "dismiss" : "apply";
    const suggestion = await prisma.pricingSuggestion.findFirst({
      where: {
        id: validation.data.suggestionId,
        property: { userId: auth.session.userId },
      },
      include: {
        property: {
          select: { id: true, nightlyRate: true },
        },
      },
    });

    if (!suggestion) {
      return jsonError("Suggerimento non trovato", 404);
    }

    if (action === "dismiss") {
      const updatedSuggestion = await prisma.pricingSuggestion.update({
        where: { id: suggestion.id },
        data: { status: "dismissed" },
      });

      revalidatePath("/dashboard/pricing");
      return Response.json({ suggestion: updatedSuggestion, property: null });
    }

    const [updatedProperty, updatedSuggestion] = await prisma.$transaction([
      prisma.property.update({
        where: { id: suggestion.propertyId },
        data: { nightlyRate: suggestion.suggestedRate },
        select: { id: true, nightlyRate: true },
      }),
      prisma.pricingSuggestion.update({
        where: { id: suggestion.id },
        data: { status: "applied" },
      }),
    ]);

    revalidatePath("/dashboard/pricing");
    revalidatePath("/dashboard/properties");
    revalidatePath(`/dashboard/properties/${suggestion.propertyId}`);

    return Response.json({ suggestion: updatedSuggestion, property: updatedProperty });
  } catch {
    return jsonError("Errore interno", 500);
  }
}
