// Feature 6: Tassa di Soggiorno Calculator & Tracker
// Municipality-specific tourist tax rules for Forlì-Cesena province

export interface TaxRule {
  municipality: string;
  province: string;
  ratePerPerson: number; // EUR per person per night
  maxNights: number;
  childExemptAge: number;
  isActive: boolean;
}

export interface TaxCalculation {
  municipality: string;
  ratePerPerson: number;
  totalGuests: number;
  exemptGuests: number;
  taxableGuests: number;
  nights: number;
  taxableNights: number;
  totalTax: number;
  breakdown: string;
}

// Seed data for Forlì-Cesena province municipalities
export const DEFAULT_TAX_RULES: TaxRule[] = [
  {
    municipality: "Forlì",
    province: "FC",
    ratePerPerson: 2.0,
    maxNights: 7,
    childExemptAge: 14,
    isActive: true,
  },
  {
    municipality: "Cesena",
    province: "FC",
    ratePerPerson: 2.5,
    maxNights: 5,
    childExemptAge: 12,
    isActive: true,
  },
  {
    municipality: "Bertinoro",
    province: "FC",
    ratePerPerson: 1.5,
    maxNights: 7,
    childExemptAge: 10,
    isActive: true,
  },
  {
    municipality: "Forlimpopoli",
    province: "FC",
    ratePerPerson: 1.5,
    maxNights: 7,
    childExemptAge: 12,
    isActive: true,
  },
  {
    municipality: "Castrocaro Terme",
    province: "FC",
    ratePerPerson: 2.0,
    maxNights: 10,
    childExemptAge: 14,
    isActive: true,
  },
  {
    municipality: "Predappio",
    province: "FC",
    ratePerPerson: 1.0,
    maxNights: 7,
    childExemptAge: 12,
    isActive: true,
  },
];

export function calculateTouristTax(
  municipality: string,
  totalGuests: number,
  nights: number,
  childGuests: number = 0,
  customRule?: TaxRule
): TaxCalculation {
  const rule =
    customRule ??
    DEFAULT_TAX_RULES.find(
      (r) => r.municipality.toLowerCase() === municipality.toLowerCase() && r.isActive
    );

  if (!rule) {
    return {
      municipality,
      ratePerPerson: 0,
      totalGuests,
      exemptGuests: 0,
      taxableGuests: totalGuests,
      nights,
      taxableNights: nights,
      totalTax: 0,
      breakdown: `Nessuna regola trovata per ${municipality}`,
    };
  }

  const taxableGuests = Math.max(0, totalGuests - childGuests);
  const taxableNights = Math.min(nights, rule.maxNights);
  const totalTax = taxableGuests * taxableNights * rule.ratePerPerson;

  const breakdown = [
    `${taxableGuests} ospiti tassabili × ${taxableNights} notti × €${rule.ratePerPerson.toFixed(2)}`,
    childGuests > 0 ? `(${childGuests} bambini sotto ${rule.childExemptAge} anni esenti)` : "",
    nights > rule.maxNights
      ? `(max ${rule.maxNights} notti tassabili su ${nights} totali)`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    municipality,
    ratePerPerson: rule.ratePerPerson,
    totalGuests,
    exemptGuests: childGuests,
    taxableGuests,
    nights,
    taxableNights,
    totalTax,
    breakdown,
  };
}

export function getQuarterLabel(date: Date): string {
  const q = Math.ceil((date.getMonth() + 1) / 3);
  return `${date.getFullYear()}-Q${q}`;
}

export function getQuarterDeadline(quarter: string): Date {
  const [year, q] = quarter.split("-Q").map(Number);
  // Deadline is typically 15 days after quarter end
  const monthEnd = q * 3;
  return new Date(year, monthEnd, 15);
}

export function formatTaxAmount(amount: number): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(amount);
}
