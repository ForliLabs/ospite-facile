// E2E Test: Component Showcase
// Critical Flow #4: Component library renders correctly

import { test, expect } from "@playwright/test";

test.describe("Component Library Showcase", () => {
  test("component showcase page loads", async ({ page }) => {
    await page.goto("/dev/components");

    await expect(page.locator("text=Component Library")).toBeVisible();
  });

  test("DataTable component renders with data", async ({ page }) => {
    await page.goto("/dev/components");

    // Should render table headers
    await expect(page.locator("text=Proprietà").first()).toBeVisible();

    // Should render table data rows
    const tableRows = page.locator("table tbody tr");
    const count = await tableRows.count();
    expect(count).toBeGreaterThan(0);
  });

  test("StatusBadge variants render", async ({ page }) => {
    await page.goto("/dev/components");

    await expect(page.locator("text=Attivo")).toBeVisible();
    await expect(page.locator("text=In attesa")).toBeVisible();
    await expect(page.locator("text=Errore").first()).toBeVisible();
  });

  test("Modal opens and closes", async ({ page }) => {
    await page.goto("/dev/components");

    // Click open button
    await page.click("text=Apri Modal");

    // Modal should be visible
    await expect(page.locator("text=Conferma azione")).toBeVisible();

    // Close modal
    await page.click("text=Annulla");

    // Modal should be closed
    await expect(page.locator("text=Conferma azione")).not.toBeVisible();
  });

  test("Tabs switch content", async ({ page }) => {
    await page.goto("/dev/components");

    // Click a different tab
    const detailsTab = page.locator("button[role='tab']:has-text('Dettagli')");
    await detailsTab.click();

    // Should show the new tab content
    await expect(page.locator("text=details")).toBeVisible();
  });
});
