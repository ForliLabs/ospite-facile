// Tests for booking creation side effects: lifecycle + tax calculation
import { calculateTouristTax } from "@/lib/tax-calculator";
import { isValidTransition, getNextTransitions } from "@/lib/booking-lifecycle";
import { calculateNightCount, validateBookingDates } from "@/lib/utils";

describe("Booking Creation Side Effects", () => {
  describe("Tax calculation on booking create", () => {
    it("should calculate tax for a booking in Forlì", () => {
      const guests = 2;
      const nights = 3;
      const tax = calculateTouristTax("Forlì", guests, nights);

      expect(tax.totalTax).toBe(12.0); // 2 × 3 × €2.00
      expect(tax.municipality).toBe("Forlì");
      expect(tax.taxableGuests).toBe(2);
      expect(tax.taxableNights).toBe(3);
    });

    it("should calculate correct nights from date range", () => {
      const startDate = "2026-07-01";
      const endDate = "2026-07-05";
      const nightCount = calculateNightCount(startDate, endDate);
      expect(nightCount).toBe(4);

      const tax = calculateTouristTax("Forlì", 2, nightCount);
      expect(tax.totalTax).toBe(16.0); // 2 × 4 × €2.00
    });

    it("should return zero tax for unknown municipality", () => {
      const tax = calculateTouristTax("Milano", 2, 3);
      expect(tax.totalTax).toBe(0);
    });

    it("should cap taxable nights at maxNights", () => {
      const tax = calculateTouristTax("Forlì", 1, 14);
      // Forlì maxNights=7, so 1 × 7 × €2.00 = €14.00
      expect(tax.taxableNights).toBe(7);
      expect(tax.totalTax).toBe(14.0);
    });
  });

  describe("Lifecycle initialization on booking create", () => {
    it("should allow transition from created to documents_pending", () => {
      expect(isValidTransition("created", "documents_pending")).toBe(true);
    });

    it("should not allow skipping lifecycle states", () => {
      expect(isValidTransition("created", "checked_in")).toBe(false);
      expect(isValidTransition("created", "archived")).toBe(false);
    });

    it("should have next transitions from created state", () => {
      const transitions = getNextTransitions("created");
      expect(transitions.length).toBeGreaterThan(0);
      expect(transitions[0].next).toBe("documents_pending");
    });

    it("should have an action for the initial transition", () => {
      const transitions = getNextTransitions("created");
      expect(transitions[0].action).toContain("communication");
    });
  });

  describe("Date validation logic", () => {
    it("should detect startDate >= endDate as invalid", () => {
      const err = validateBookingDates("2026-07-05", "2026-07-01");
      expect(err).not.toBeNull();
    });

    it("should detect same-day as invalid", () => {
      const err = validateBookingDates("2026-07-01", "2026-07-01");
      expect(err).not.toBeNull();
    });

    it("should accept valid date range", () => {
      const err = validateBookingDates("2026-07-01", "2026-07-05");
      expect(err).toBeNull();
    });

    it("should reject invalid calendar date", () => {
      const err = validateBookingDates("2026-02-30", "2026-07-05");
      expect(err).not.toBeNull();
    });
  });
});
