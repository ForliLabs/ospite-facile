// Unit tests for job-engine.ts
import { DEFAULT_SCHEDULES, JobEngine, parseCronInterval } from "@/lib/job-engine";

describe("Job Engine", () => {
  let engine: JobEngine;

  beforeEach(() => {
    engine = new JobEngine();
  });

  afterEach(() => {
    engine.stop();
  });

  describe("parseCronInterval", () => {
    it("should parse */15 as 15 minutes", () => {
      expect(parseCronInterval("*/15 * * * *")).toBe(15 * 60 * 1000);
    });

    it("should parse */5 as 5 minutes", () => {
      expect(parseCronInterval("*/5 * * * *")).toBe(5 * 60 * 1000);
    });

    it("should parse hourly", () => {
      expect(parseCronInterval("0 * * * *")).toBe(60 * 60 * 1000);
    });

    it("should default to 1 minute for invalid cron", () => {
      expect(parseCronInterval("bad")).toBe(60000);
    });
  });

  describe("enqueue", () => {
    it("should add job to queue", async () => {
      const job = await engine.enqueue("ical_sync", { propertyId: "test" });
      expect(typeof job.id).toBe("string");
      expect(job.status).toBe("pending");
      expect(await engine.getQueue()).toHaveLength(1);
    });

    it("should sort by priority", async () => {
      await engine.enqueue("ical_sync", {}, { priority: "low" });
      await engine.enqueue("lifecycle_transition", {}, { priority: "critical" });
      await engine.enqueue("tax_reminder", {}, { priority: "normal" });

      const queue = await engine.getQueue();
      expect(queue[0].priority).toBe("critical");
      expect(queue[1].priority).toBe("normal");
      expect(queue[2].priority).toBe("low");
    });
  });

  describe("processNext", () => {
    it("should process pending job", async () => {
      await engine.enqueue("ical_sync", { propertyId: "p1" });
      const result = await engine.processNext();

      expect(result).not.toBeNull();
      expect(result?.status).toBe("completed");
      expect(await engine.getQueue()).toHaveLength(0);
      expect(await engine.getHistory()).toHaveLength(1);
    });

    it("should return null when queue is empty", async () => {
      const result = await engine.processNext();
      expect(result).toBeNull();
    });

    it("should fail for unknown job type", async () => {
      await engine.enqueue("unknown_type", {});
      const result = await engine.processNext();

      expect(result?.status).toBe("failed");
      expect(result?.error).toContain("No handler");
    });

    it("should not process future-scheduled jobs", async () => {
      await engine.enqueue("ical_sync", {}, {
        scheduledFor: new Date(Date.now() + 60000),
      });
      const result = await engine.processNext();
      expect(result).toBeNull();
    });
  });

  describe("getStats", () => {
    it("should return engine statistics", async () => {
      const stats = await engine.getStats();
      expect(stats.registeredHandlers).toBeGreaterThan(0);
      expect(stats.isRunning).toBe(false);
      expect(stats.queueLength).toBe(0);
    });
  });

  describe("DEFAULT_SCHEDULES", () => {
    it("should define standard schedules", () => {
      expect(DEFAULT_SCHEDULES.length).toBeGreaterThanOrEqual(5);
      expect(DEFAULT_SCHEDULES.every((schedule) => schedule.type && schedule.cronExpression)).toBe(true);
    });
  });
});
