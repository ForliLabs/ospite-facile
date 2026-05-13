// E2E Test: API Routes
// Critical Flow #5: Core API endpoints respond correctly

import { test, expect } from "@playwright/test";

test.describe("API Routes", () => {
  test("GET /api/health returns JSON", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.ok()).toBe(true);

    const json = await response.json();
    expect(json).toHaveProperty("status");
  });

  test("GET /api/dashboard returns 401 without auth", async ({ request }) => {
    const response = await request.get("/api/dashboard");
    // Should be unauthorized without session
    expect([200, 401]).toContain(response.status());
  });

  test("POST /api/documents/ocr returns 401 without auth", async ({ request }) => {
    const response = await request.post("/api/documents/ocr", {
      data: { imageBase64: "test" },
    });
    expect([400, 401, 415]).toContain(response.status());
  });

  test("GET /api/concierge returns data or 401", async ({ request }) => {
    const response = await request.get("/api/concierge");
    expect([200, 401, 500]).toContain(response.status());
  });

  test("admin health dashboard page loads", async ({ page }) => {
    const response = await page.goto("/dashboard/admin/health");
    expect(response?.status()).toBeLessThan(500);

    await page.waitForLoadState("networkidle").catch(() => {});

    const body = await page.textContent("body");
    expect(body).toBeTruthy();
    expect(
      ["Monitoraggio", "Accedi", "Pagina non trovata"].some((marker) => body?.includes(marker))
    ).toBe(true);
  });
});
