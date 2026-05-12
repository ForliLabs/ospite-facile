import { test as base, type Page } from "@playwright/test";

// Page Object Models for Ospite Facile

export class LoginPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto("/auth/login");
  }

  async fillEmail(email: string) {
    await this.page.fill('input[name="email"], input[type="email"]', email);
  }

  async fillPassword(password: string) {
    await this.page.fill('input[name="password"], input[type="password"]', password);
  }

  async submit() {
    await this.page.click('button[type="submit"]');
  }

  async login(email: string, password: string) {
    await this.goto();
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.submit();
  }
}

export class DashboardPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto("/dashboard");
  }

  async waitForLoad() {
    await this.page.waitForSelector("text=Dashboard operativa", { timeout: 10_000 }).catch(() => {
      // Page might load with different text based on locale
    });
  }

  async getStatCardValue(label: string) {
    const card = this.page.locator(`text=${label}`).locator("..");
    return card.locator("p.text-3xl").textContent();
  }

  async navigateTo(label: string) {
    await this.page.click(`nav >> text=${label}`);
  }
}

export class PropertiesPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto("/dashboard/properties");
  }

  async getPropertyCount() {
    const rows = this.page.locator("table tbody tr, [data-testid='property-card']");
    return rows.count();
  }
}

export class HealthPage {
  constructor(private page: Page) {}

  async checkApi() {
    const response = await this.page.request.get("/api/health");
    return response.json();
  }
}

// Extended test fixture with page objects
export const test = base.extend<{
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  propertiesPage: PropertiesPage;
  healthPage: HealthPage;
}>({
  loginPage: async ({ page }, applyFixture) => {
    await applyFixture(new LoginPage(page));
  },
  dashboardPage: async ({ page }, applyFixture) => {
    await applyFixture(new DashboardPage(page));
  },
  propertiesPage: async ({ page }, applyFixture) => {
    await applyFixture(new PropertiesPage(page));
  },
  healthPage: async ({ page }, applyFixture) => {
    await applyFixture(new HealthPage(page));
  },
});

export { expect } from "@playwright/test";
