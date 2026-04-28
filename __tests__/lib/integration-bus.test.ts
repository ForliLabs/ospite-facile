// Unit tests for integration-bus.ts
import {
  StripeAdapter,
  EmailAdapter,
  WhatsAppAdapter,
  GenericHttpAdapter,
  IntegrationBus,
  executeWithRetry,
  addToDeadLetterQueue,
  getDeadLetterQueue,
  resolveDeadLetterEntry,
  verifyStripeWebhook,
  type IntegrationConfig,
  type RetryPolicy,
} from "@/lib/integration-bus";

const testConfig: IntegrationConfig = {
  provider: "stripe",
  testMode: true,
  retryPolicy: { maxRetries: 3, baseDelayMs: 10, maxDelayMs: 100, backoffMultiplier: 2 },
};

describe("Integration Bus", () => {
  describe("StripeAdapter (test mode)", () => {
    it("should return simulated checkout session", async () => {
      const adapter = new StripeAdapter(testConfig);
      const result = await adapter.execute({
        priceId: "price_test",
        successUrl: "https://example.com/success",
        cancelUrl: "https://example.com/cancel",
      });

      expect(result.success).toBe(true);
      expect(result.data?.sessionId).toMatch(/^cs_test_/);
      expect(result.data?.checkoutUrl).toContain("stripe.com");
    });

    it("should report healthy status in test mode", async () => {
      const adapter = new StripeAdapter(testConfig);
      const health = await adapter.healthCheck();
      expect(health.status).toBe("healthy");
    });
  });

  describe("EmailAdapter (test mode)", () => {
    it("should return simulated email send", async () => {
      const adapter = new EmailAdapter({ ...testConfig, provider: "resend" });
      const result = await adapter.execute({
        to: "guest@example.com",
        subject: "Benvenuto",
        html: "<p>Ciao!</p>",
      });

      expect(result.success).toBe(true);
      expect(result.data?.messageId).toMatch(/^msg_test_/);
    });
  });

  describe("WhatsAppAdapter (test mode)", () => {
    it("should return simulated WhatsApp message", async () => {
      const adapter = new WhatsAppAdapter({ ...testConfig, provider: "twilio" });
      const result = await adapter.execute({
        to: "+39123456789",
        body: "Benvenuto a casa!",
      });

      expect(result.success).toBe(true);
      expect(result.data?.messageSid).toMatch(/^SM_test_/);
    });
  });

  describe("IntegrationBus", () => {
    it("should register and retrieve adapters", () => {
      const bus = new IntegrationBus();
      const adapter = new StripeAdapter(testConfig);
      bus.register(adapter);

      const retrieved = bus.getAdapter("stripe");
      expect(retrieved).toBe(adapter);
    });

    it("should health check all adapters", async () => {
      const bus = new IntegrationBus();
      bus.register(new StripeAdapter(testConfig));
      bus.register(new EmailAdapter({ ...testConfig, provider: "resend" }));

      const health = await bus.healthCheckAll();
      expect(health).toHaveLength(2);
    });
  });

  describe("executeWithRetry", () => {
    it("should succeed on first attempt if result is ok", async () => {
      const adapter = new StripeAdapter(testConfig);
      const policy: RetryPolicy = { maxRetries: 3, baseDelayMs: 10, maxDelayMs: 100, backoffMultiplier: 2 };
      const result = await executeWithRetry(adapter, {
        priceId: "price_test",
        successUrl: "https://a.com",
        cancelUrl: "https://b.com",
      }, policy);

      expect(result.success).toBe(true);
    });
  });

  describe("Dead Letter Queue", () => {
    it("should add and retrieve entries", () => {
      const before = getDeadLetterQueue().length;
      addToDeadLetterQueue({
        provider: "stripe",
        operation: "checkout",
        payload: { test: true },
        error: "timeout",
        attempts: 3,
      });

      const after = getDeadLetterQueue();
      expect(after.length).toBe(before + 1);
      expect(after[after.length - 1].status).toBe("pending");
    });

    it("should resolve entries", () => {
      const queue = getDeadLetterQueue();
      if (queue.length > 0) {
        const id = queue[queue.length - 1].id;
        expect(resolveDeadLetterEntry(id)).toBe(true);
        const updated = getDeadLetterQueue().find(e => e.id === id);
        expect(updated?.status).toBe("resolved");
      }
    });
  });
});
