// E2E Test: Dashboard Pages Load
// Critical Flow #3: Core dashboard pages render without errors

import { test, expect } from "@playwright/test";

const DASHBOARD_PAGES = [
  { path: "/dashboard", name: "Panoramica" },
  { path: "/dashboard/properties", name: "Proprietà" },
  { path: "/dashboard/guests", name: "Ospiti" },
  { path: "/dashboard/lifecycle", name: "Orchestratore" },
  { path: "/dashboard/revenue-intelligence", name: "Revenue Intelligence" },
  { path: "/dashboard/calendar-center", name: "Calendario" },
  { path: "/dashboard/cleaning", name: "Pulizie" },
  { path: "/dashboard/compliance", name: "Compliance" },
  { path: "/dashboard/tax", name: "Tassa Soggiorno" },
  { path: "/dashboard/notifications", name: "Notifiche" },
];

for (const page of DASHBOARD_PAGES) {
  test(`dashboard page "${page.name}" (${page.path}) loads without errors`, async ({ page: p }) => {
    // Track console errors
    const errors: string[] = [];
    p.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    const response = await p.goto(page.path);

    // Should not return a 500 error
    expect(response?.status()).toBeLessThan(500);

    // Should render something (not a blank page)
    const body = await p.textContent("body");
    expect(body?.length).toBeGreaterThan(10);

    // Should not have React hydration errors or unhandled exceptions
    const criticalErrors = errors.filter(
      (e) => e.includes("Unhandled") || e.includes("hydration") || e.includes("TypeError")
    );
    expect(criticalErrors).toEqual([]);
  });
}
