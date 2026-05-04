// E2E Test: Health Check API
// Critical Flow #1: System health verification

import { test, expect } from "../fixtures/page-objects";

test.describe("Health Check API", () => {
  test("GET /api/health returns healthy status", async ({ healthPage }) => {
    const health = await healthPage.checkApi();

    expect(health).toHaveProperty("status");
    expect(health).toHaveProperty("uptime");
    expect(health).toHaveProperty("timestamp");
    expect(health).toHaveProperty("checks");
    expect(health).toHaveProperty("version");
    expect(["healthy", "degraded", "unhealthy"]).toContain(health.status);
    expect(typeof health.uptime).toBe("number");
  });

  test("health check includes database status", async ({ healthPage }) => {
    const health = await healthPage.checkApi();

    expect(health.checks).toHaveProperty("database");
    expect(health.checks.database).toHaveProperty("status");
  });

  test("health check includes memory status", async ({ healthPage }) => {
    const health = await healthPage.checkApi();

    expect(health.checks).toHaveProperty("memory");
    expect(health.checks.memory.status).toBeTruthy();
  });
});
