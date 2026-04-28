// Unit tests for communication.ts
import {
  interpolateTemplate,
  getTriggerLabel,
} from "@/lib/communication";

describe("Communication Pipeline", () => {
  describe("interpolateTemplate", () => {
    it("should replace template variables", () => {
      const template = "Ciao {{guestName}}, benvenuto a {{propertyName}}!";
      const result = interpolateTemplate(template, {
        guestName: "Marco Rossi",
        propertyName: "Appartamento Centro",
      });

      expect(result).toBe("Ciao Marco Rossi, benvenuto a Appartamento Centro!");
    });

    it("should handle missing variables gracefully", () => {
      const template = "Check-in: {{checkInDate}} alle {{checkInTime}}";
      const result = interpolateTemplate(template, {
        checkInDate: "15/06/2026",
      });

      expect(result).toContain("15/06/2026");
      expect(result).toContain("{{checkInTime}}");
    });

    it("should handle empty template", () => {
      expect(interpolateTemplate("", {})).toBe("");
    });

    it("should replace multiple occurrences", () => {
      const template = "{{guestName}} - Conferma per {{guestName}}";
      const result = interpolateTemplate(template, { guestName: "Anna" });
      expect(result).toBe("Anna - Conferma per Anna");
    });
  });

  describe("getTriggerLabel", () => {
    it("should return Italian labels", () => {
      expect(getTriggerLabel("booking_confirmed")).toBe("Conferma prenotazione");
      expect(getTriggerLabel("pre_arrival_48h")).toBe("Pre-arrivo (48h)");
      expect(getTriggerLabel("checkout_reminder")).toBe("Promemoria checkout");
    });
  });
});
