// Unit tests for pricing-engine.ts
import {
  calculateDynamicPrice,
  DEFAULT_PRICING_RULES,
} from "@/lib/pricing-engine";

describe("Pricing Engine", () => {
  describe("DEFAULT_PRICING_RULES", () => {
    it("should define rule configs", () => {
      expect(DEFAULT_PRICING_RULES.length).toBeGreaterThan(0);
      DEFAULT_PRICING_RULES.forEach(rule => {
        expect(rule.type).toBeDefined();
        expect(rule.name).toBeDefined();
      });
    });
  });

  describe("calculateDynamicPrice", () => {
    it("should apply weekend uplift on Saturday", () => {
      const result = calculateDynamicPrice(100, "2026-06-13", [
        { type: "weekend_uplift", name: "Weekend", adjustment: 20, isPercent: true, conditions: {}, priority: 0 },
      ]);

      expect(result.suggestedRate).toBeGreaterThan(100);
    });

    it("should return base rate when no rules apply on weekday", () => {
      const result = calculateDynamicPrice(100, "2026-06-15", [
        { type: "weekend_uplift", name: "Weekend", adjustment: 20, isPercent: true, conditions: {}, priority: 0 },
      ]);

      expect(result.suggestedRate).toBe(100);
    });

    it("should handle empty rules", () => {
      const result = calculateDynamicPrice(100, "2026-06-15", []);
      expect(result.suggestedRate).toBe(100);
    });
  });
});
