// Unit tests for property API validation and booking schema
import { validate, propertySchema, bookingSchema, z } from "@/lib/validation";

describe("Property Schema Validation", () => {
  const validProperty = {
    name: "Appartamento Centro",
    address: "Via Roma 10, Forlì",
    city: "Forlì",
    province: "FC",
  };

  it("should accept valid minimal property", () => {
    const result = validate(propertySchema, validProperty);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Appartamento Centro");
      expect(result.data.city).toBe("Forlì");
    }
  });

  it("should accept property with all optional fields", () => {
    const full = {
      ...validProperty,
      description: "Bellissimo appartamento",
      status: "occupato",
      nightlyRate: 120,
      minNights: 2,
      cleaningFee: 50,
    };
    const result = validate(propertySchema, full);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.nightlyRate).toBe(120);
      expect(result.data.minNights).toBe(2);
    }
  });

  it("should reject property with missing required fields", () => {
    const result = validate(propertySchema, { name: "A" });
    expect(result.success).toBe(false);
  });

  it("should reject property with short name", () => {
    const result = validate(propertySchema, { ...validProperty, name: "A" });
    expect(result.success).toBe(false);
  });

  it("should reject negative nightly rate", () => {
    const result = validate(propertySchema, { ...validProperty, nightlyRate: -10 });
    expect(result.success).toBe(false);
  });

  it("should reject minNights above 365", () => {
    const result = validate(propertySchema, { ...validProperty, minNights: 400 });
    expect(result.success).toBe(false);
  });
});

describe("Booking Schema Validation", () => {
  const validBooking = {
    propertyId: "prop-123",
    guestName: "Mario Rossi",
    startDate: "2026-07-01",
    endDate: "2026-07-05",
    channel: "Airbnb",
    guests: 2,
  };

  it("should accept valid minimal booking", () => {
    const result = validate(bookingSchema, validBooking);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.guestName).toBe("Mario Rossi");
      expect(result.data.guests).toBe(2);
    }
  });

  it("should accept booking with all optional fields", () => {
    const full = {
      ...validBooking,
      guestEmail: "mario@example.com",
      guestPhone: "+39 333 1234567",
      totalAmount: 480,
      notes: "Arrivo tardi",
    };
    const result = validate(bookingSchema, full);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.guestEmail).toBe("mario@example.com");
      expect(result.data.totalAmount).toBe(480);
    }
  });

  it("should reject booking with missing propertyId", () => {
    const { propertyId: _, ...rest } = validBooking;
    const result = validate(bookingSchema, rest);
    expect(result.success).toBe(false);
  });

  it("should reject booking with zero guests", () => {
    const result = validate(bookingSchema, { ...validBooking, guests: 0 });
    expect(result.success).toBe(false);
  });

  it("should reject booking with invalid email", () => {
    const result = validate(bookingSchema, { ...validBooking, guestEmail: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("should reject negative totalAmount", () => {
    const result = validate(bookingSchema, { ...validBooking, totalAmount: -100 });
    expect(result.success).toBe(false);
  });
});

describe("Booking Update Schema", () => {
  const bookingUpdateSchema = z.object({
    guestName: z.string().min(2).max(120).optional(),
    guestEmail: z.string().max(200).optional(),
    guestPhone: z.string().max(32).optional(),
    startDate: z.string().min(10).max(10).optional(),
    endDate: z.string().min(10).max(10).optional(),
    channel: z.string().min(2).max(50).optional(),
    guests: z.number().min(1).max(30).optional(),
    totalAmount: z.number().min(0).optional(),
    notes: z.string().max(2_000).optional(),
  });

  it("should accept partial update with guestName only", () => {
    const result = validate(bookingUpdateSchema, { guestName: "Luigi Bianchi" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.guestName).toBe("Luigi Bianchi");
      expect(result.data.startDate).toBeUndefined();
    }
  });

  it("should accept empty object (no-op update)", () => {
    const result = validate(bookingUpdateSchema, {});
    expect(result.success).toBe(true);
  });

  it("should reject short guest name in update", () => {
    const result = validate(bookingUpdateSchema, { guestName: "A" });
    expect(result.success).toBe(false);
  });
});
