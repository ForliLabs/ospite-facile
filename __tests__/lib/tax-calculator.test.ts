// Unit tests for tax-calculator.ts
import {
  DEFAULT_TAX_RULES,
  calculateTouristTax,
  formatTaxAmount,
  getQuarterLabel,
} from "@/lib/tax-calculator";

describe("Tax Calculator - Tassa di Soggiorno", () => {
  describe("DEFAULT_TAX_RULES", () => {
    it("should contain Forlì-Cesena province municipalities", () => {
      expect(DEFAULT_TAX_RULES.length).toBeGreaterThanOrEqual(3);
      const forli = DEFAULT_TAX_RULES.find(r => r.municipality === "Forlì");
      expect(forli).toBeDefined();
      expect(forli!.province).toBe("FC");
      expect(forli!.ratePerPerson).toBe(2.0);
    });

    it("should have active rules with positive rates", () => {
      DEFAULT_TAX_RULES.forEach(rule => {
        expect(rule.ratePerPerson).toBeGreaterThan(0);
        expect(rule.maxNights).toBeGreaterThan(0);
        expect(rule.childExemptAge).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe("calculateTouristTax", () => {
    it("should calculate tax for standard stay in Forlì", () => {
      const result = calculateTouristTax("Forlì", 2, 3, 0);

      // 2 guests × €2.00/night × 3 nights = €12.00
      expect(result.totalTax).toBe(12.0);
      expect(result.taxableGuests).toBe(2);
      expect(result.taxableNights).toBe(3);
    });

    it("should cap nights at maxNights", () => {
      const result = calculateTouristTax("Forlì", 1, 10, 0);

      // 1 guest × €2.00/night × 7 nights (capped) = €14.00
      expect(result.totalTax).toBe(14.0);
      expect(result.taxableNights).toBe(7);
    });

    it("should exempt children under age threshold", () => {
      const result = calculateTouristTax("Forlì", 4, 2, 2);

      // (4-2) taxable guests × €2.00/night × 2 nights = €8.00
      expect(result.taxableGuests).toBe(2);
      expect(result.totalTax).toBe(8.0);
    });

    it("should return zero tax for unknown municipality", () => {
      const result = calculateTouristTax("NonExistent", 2, 3, 0);
      expect(result.totalTax).toBe(0);
    });

    it("should handle zero guests", () => {
      const result = calculateTouristTax("Forlì", 0, 3, 0);
      expect(result.totalTax).toBe(0);
    });
  });

  describe("formatTaxAmount", () => {
    it("should format amount as currency string", () => {
      const result = formatTaxAmount(20.0);
      expect(result).toContain("20");
    });
  });

  describe("getQuarterLabel", () => {
    it("should return quarter label for date", () => {
      const result = getQuarterLabel(new Date("2026-03-15"));
      expect(result).toContain("Q1");
    });
  });
});
