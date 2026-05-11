// Feature 8: Dynamic Pricing Engine
// Rules-based pricing with local event awareness and ML-lite recommendations

export interface PricingRuleConfig {
  type: PricingRuleType;
  name: string;
  adjustment: number; // percentage or absolute
  isPercent: boolean;
  conditions: PricingConditions;
  priority: number;
}

export type PricingRuleType =
  | "weekend_uplift"
  | "seasonal"
  | "event"
  | "last_minute"
  | "min_stay"
  | "high_demand"
  | "low_demand";

export interface PricingConditions {
  daysOfWeek?: number[]; // 0=Sun, 6=Sat
  dateRange?: { start: string; end: string };
  daysBeforeCheckIn?: { min?: number; max?: number };
  eventName?: string;
  occupancyThreshold?: number;
}

export interface PricingSuggestionData {
  date: string;
  baseRate: number;
  suggestedRate: number;
  appliedRules: string[];
  reason: string;
  confidence: number;
}

export interface LocalEventData {
  name: string;
  startDate: string;
  endDate: string;
  location: string;
  category: string;
  priceImpact: number;
}

// Romagna-specific events that affect pricing
export const ROMAGNA_EVENTS: LocalEventData[] = [
  {
    name: "Fiera di Forlì",
    startDate: "2026-03-15",
    endDate: "2026-03-18",
    location: "Forlì",
    category: "fiera",
    priceImpact: 25,
  },
  {
    name: "Notte Rosa",
    startDate: "2026-07-04",
    endDate: "2026-07-06",
    location: "Riviera Romagnola",
    category: "festival",
    priceImpact: 35,
  },
  {
    name: "Festival del Sangiovese",
    startDate: "2026-09-12",
    endDate: "2026-09-14",
    location: "Bertinoro",
    category: "festival",
    priceImpact: 20,
  },
  {
    name: "Fiera di San Martino",
    startDate: "2026-11-11",
    endDate: "2026-11-13",
    location: "Forlì",
    category: "fiera",
    priceImpact: 15,
  },
  {
    name: "Festa dell'Ospitalità",
    startDate: "2026-09-05",
    endDate: "2026-09-07",
    location: "Bertinoro",
    category: "cultural",
    priceImpact: 18,
  },
  {
    name: "Sagra della Porchetta",
    startDate: "2026-06-20",
    endDate: "2026-06-22",
    location: "Predappio",
    category: "festival",
    priceImpact: 10,
  },
  {
    name: "Settimana del Buon Vivere",
    startDate: "2026-09-26",
    endDate: "2026-10-04",
    location: "Forlì-Cesena",
    category: "cultural",
    priceImpact: 12,
  },
  {
    name: "Natale a Forlì",
    startDate: "2026-12-08",
    endDate: "2026-12-26",
    location: "Forlì",
    category: "cultural",
    priceImpact: 20,
  },
];

// Default pricing rules
export const DEFAULT_PRICING_RULES: PricingRuleConfig[] = [
  {
    type: "weekend_uplift",
    name: "Maggiorazione weekend",
    adjustment: 15,
    isPercent: true,
    conditions: { daysOfWeek: [5, 6] }, // Fri-Sat
    priority: 1,
  },
  {
    type: "last_minute",
    name: "Sconto last minute",
    adjustment: -10,
    isPercent: true,
    conditions: { daysBeforeCheckIn: { min: 0, max: 2 } },
    priority: 2,
  },
  {
    type: "seasonal",
    name: "Alta stagione estiva",
    adjustment: 20,
    isPercent: true,
    conditions: { dateRange: { start: "06-15", end: "09-15" } },
    priority: 3,
  },
  {
    type: "seasonal",
    name: "Bassa stagione invernale",
    adjustment: -15,
    isPercent: true,
    conditions: { dateRange: { start: "11-01", end: "02-28" } },
    priority: 3,
  },
  {
    type: "min_stay",
    name: "Sconto soggiorno lungo (7+ notti)",
    adjustment: -8,
    isPercent: true,
    conditions: { daysBeforeCheckIn: { min: 7 } },
    priority: 4,
  },
];

/**
 * Calculate the suggested price for a specific date
 */
export function calculateDynamicPrice(
  baseRate: number,
  date: string,
  rules: PricingRuleConfig[],
  events: LocalEventData[] = ROMAGNA_EVENTS
): PricingSuggestionData {
  const targetDate = new Date(date);
  const dayOfWeek = targetDate.getDay();
  const now = new Date();
  const daysUntil = Math.ceil(
    (targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );

  let adjustedRate = baseRate;
  const appliedRules: string[] = [];

  // Sort by priority
  const sortedRules = [...rules].sort((a, b) => a.priority - b.priority);

  for (const rule of sortedRules) {
    if (!shouldApplyRule(rule, dayOfWeek, date, daysUntil)) continue;

    const adjustment = rule.isPercent
      ? baseRate * (rule.adjustment / 100)
      : rule.adjustment;

    adjustedRate += adjustment;
    appliedRules.push(
      `${rule.name}: ${rule.adjustment > 0 ? "+" : ""}${rule.adjustment}${rule.isPercent ? "%" : "€"}`
    );
  }

  // Check for local events
  for (const event of events) {
    if (date >= event.startDate && date <= event.endDate) {
      const eventAdjustment = baseRate * (event.priceImpact / 100);
      adjustedRate += eventAdjustment;
      appliedRules.push(`Evento "${event.name}": +${event.priceImpact}%`);
    }
  }

  // Floor price: never go below 60% of base rate
  const floorPrice = baseRate * 0.6;
  if (adjustedRate < floorPrice) {
    adjustedRate = floorPrice;
    appliedRules.push("Prezzo minimo applicato (60% della tariffa base)");
  }

  // Round to nearest euro
  adjustedRate = Math.round(adjustedRate);

  const confidence = calculateConfidence(appliedRules.length, daysUntil);

  return {
    date,
    baseRate,
    suggestedRate: adjustedRate,
    appliedRules,
    reason: appliedRules.length > 0
      ? appliedRules.join("; ")
      : "Nessuna regola applicata — tariffa base",
    confidence,
  };
}

function shouldApplyRule(
  rule: PricingRuleConfig,
  dayOfWeek: number,
  date: string,
  daysUntil: number
): boolean {
  const { conditions } = rule;
  const activeDaysOfWeek = conditions.daysOfWeek ?? (rule.type === "weekend_uplift" ? [5, 6] : undefined);

  if (activeDaysOfWeek && !activeDaysOfWeek.includes(dayOfWeek)) {
    return false;
  }

  if (conditions.dateRange) {
    const monthDay = date.substring(5); // MM-DD
    const { start, end } = conditions.dateRange;
    if (start <= end) {
      if (monthDay < start || monthDay > end) return false;
    } else {
      // Wraps around year (e.g., Nov to Feb)
      if (monthDay < start && monthDay > end) return false;
    }
  }

  if (conditions.daysBeforeCheckIn) {
    const { min, max } = conditions.daysBeforeCheckIn;
    if (min !== undefined && daysUntil < min) return false;
    if (max !== undefined && daysUntil > max) return false;
  }

  return true;
}

function calculateConfidence(ruleCount: number, daysUntil: number): number {
  // Higher confidence with more data points and longer lead time
  let confidence = 0.5;
  if (ruleCount > 0) confidence += 0.1 * Math.min(ruleCount, 3);
  if (daysUntil > 7) confidence += 0.1;
  if (daysUntil > 30) confidence += 0.1;
  return Math.min(confidence, 0.95);
}

/**
 * Generate pricing suggestions for the next N days
 */
export function generatePricingSuggestions(
  baseRate: number,
  days: number = 30,
  rules: PricingRuleConfig[] = DEFAULT_PRICING_RULES,
  events: LocalEventData[] = ROMAGNA_EVENTS
): PricingSuggestionData[] {
  const suggestions: PricingSuggestionData[] = [];
  const now = new Date();

  for (let i = 0; i < days; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() + i);
    const dateStr = date.toISOString().split("T")[0];
    suggestions.push(calculateDynamicPrice(baseRate, dateStr, rules, events));
  }

  return suggestions;
}
