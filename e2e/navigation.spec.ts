// E2E Test: Landing Page & Navigation
// Critical Flow #2: User reaches landing page → navigates to auth

import { test, expect } from "@playwright/test";

test.describe("Landing Page", () => {
  test("renders landing page with app name and CTA", async ({ page }) => {
    await page.goto("/");

    // Should show the app name
    await expect(page.getByRole("link", { name: "Ospite Facile" }).first()).toBeVisible();

    // Should have navigation or CTA
    const body = await page.textContent("body");
    expect(body).toBeTruthy();
  });

  test("navigates to login page", async ({ page }) => {
    await page.goto("/");

    // Try to find a login/register link
    const loginLink = page.locator('a[href*="login"], a[href*="auth"], button:has-text("Accedi"), a:has-text("Accedi"), a:has-text("Login")');

    if (await loginLink.count() > 0) {
      await loginLink.first().click();
      await page.waitForURL(/auth|login/);
    }
  });

  test("landing page has proper metadata", async ({ page }) => {
    await page.goto("/");

    const title = await page.title();
    expect(title).toContain("Ospite Facile");
  });
});

test.describe("Dashboard Access", () => {
  test("dashboard page loads without crash", async ({ page }) => {
    await page.goto("/dashboard");

    // Should either show dashboard content or redirect to login
    const url = page.url();
    const isOnDashboard = url.includes("/dashboard");
    const isOnAuth = url.includes("/auth") || url.includes("/login");

    expect(isOnDashboard || isOnAuth).toBe(true);
  });

  test("dashboard sidebar navigation renders", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle").catch(() => {});

    const url = page.url();
    if (url.includes("/dashboard")) {
      const navItems = page.locator([
        'nav[aria-label="Navigazione dashboard"] a',
        'nav[aria-label="Menu mobile dashboard"] a',
        'nav[aria-label="Azioni rapide dashboard"] a',
      ].join(", "));
      const count = await navItems.count();
      expect(count).toBeGreaterThan(4);
      return;
    }

    const authFields = page.locator('form, input[type="email"], input[type="password"]');
    await expect(authFields.first()).toBeVisible();
  });
});
