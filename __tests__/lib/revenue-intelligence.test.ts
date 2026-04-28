// Unit tests for revenue-intelligence.ts
import {
  calculateOtaCommission,
  computeRevPAR,
  computeADR,
  computeOccupancyRate,
} from "@/lib/revenue-intelligence";

describe("Revenue Intelligence", () => {
  describe("calculateOtaCommission", () => {
    it("should calculate 3% for Airbnb", () => {
      expect(calculateOtaCommission("Airbnb", 100)).toBe(3.0);
    });

    it("should calculate 15% for Booking.com", () => {
      expect(calculateOtaCommission("Booking.com", 200)).toBe(30.0);
    });

    it("should return 0 for direct bookings", () => {
      expect(calculateOtaCommission("Sito diretto", 500)).toBe(0);
      expect(calculateOtaCommission("direct", 500)).toBe(0);
    });

    it("should use 10% default for unknown channels", () => {
      expect(calculateOtaCommission("Unknown OTA", 100)).toBe(10.0);
    });

    it("should handle zero amount", () => {
      expect(calculateOtaCommission("Airbnb", 0)).toBe(0);
    });
  });

  describe("computeRevPAR", () => {
    it("should compute revenue per available room", () => {
      expect(computeRevPAR(10000, 100)).toBe(100.0);
    });

    it("should return 0 for zero available nights", () => {
      expect(computeRevPAR(10000, 0)).toBe(0);
    });

    it("should round to 2 decimals", () => {
      expect(computeRevPAR(1000, 3)).toBe(333.33);
    });
  });

  describe("computeADR", () => {
    it("should compute average daily rate", () => {
      expect(computeADR(5000, 50)).toBe(100.0);
    });

    it("should return 0 for zero booked nights", () => {
      expect(computeADR(5000, 0)).toBe(0);
    });
  });

  describe("computeOccupancyRate", () => {
    it("should compute occupancy percentage", () => {
      expect(computeOccupancyRate(25, 30)).toBeCloseTo(83.33, 1);
    });

    it("should return 0 for zero total nights", () => {
      expect(computeOccupancyRate(10, 0)).toBe(0);
    });

    it("should return 100 for full occupancy", () => {
      expect(computeOccupancyRate(30, 30)).toBe(100);
    });
  });
});
