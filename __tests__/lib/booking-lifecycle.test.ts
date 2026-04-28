// Unit tests for booking-lifecycle.ts
import {
  STATE_TRANSITIONS,
  isValidTransition,
  getTransitionAction,
  type LifecycleState,
} from "@/lib/booking-lifecycle";

describe("Booking Lifecycle Orchestrator", () => {
  describe("STATE_TRANSITIONS", () => {
    it("should define transitions for all states", () => {
      const states: LifecycleState[] = [
        "created", "documents_pending", "documents_received",
        "alloggiati_filed", "tax_calculated", "cleaning_scheduled",
        "checked_in", "mid_stay", "checked_out",
        "cleaning_complete", "review_requested",
      ];

      states.forEach(state => {
        expect(STATE_TRANSITIONS[state]).toBeDefined();
        expect(STATE_TRANSITIONS[state].length).toBeGreaterThan(0);
      });
    });
  });

  describe("isValidTransition", () => {
    it("should allow valid transitions", () => {
      expect(isValidTransition("created", "documents_pending")).toBe(true);
      expect(isValidTransition("documents_pending", "documents_received")).toBe(true);
    });

    it("should reject invalid transitions", () => {
      expect(isValidTransition("created", "archived")).toBe(false);
      expect(isValidTransition("checked_in", "created")).toBe(false);
    });
  });

  describe("getTransitionAction", () => {
    it("should return action for valid transition", () => {
      const action = getTransitionAction("created", "documents_pending");
      expect(action).toBeDefined();
      expect(typeof action).toBe("string");
    });

    it("should return undefined for invalid transition", () => {
      const action = getTransitionAction("created", "archived");
      expect(action).toBeUndefined();
    });
  });
});
