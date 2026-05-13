import {
  createRateLimiter,
  generateCsrfToken,
  hashPassword,
  validateCsrfToken,
  verifyPassword,
  verifyStateChangingRequest,
} from "@/lib/security";

describe("security", () => {
  beforeAll(() => {
    process.env.SESSION_SECRET = "test-session-secret-1234567890";
    process.env.ENCRYPTION_KEY = "test-encryption-key-1234567890";
  });

  describe("generateCsrfToken", () => {
    it("creates tokens that validate successfully", async () => {
      const token = await generateCsrfToken();
      await expect(validateCsrfToken(token)).resolves.toBe(true);
    });

    it("rejects tampered tokens", async () => {
      const token = await generateCsrfToken();
      const [payload, signature] = token.split(".");
      const tamperedToken = `${payload}x.${signature}`;

      await expect(validateCsrfToken(tamperedToken)).resolves.toBe(false);
    });
  });

  describe("verifyStateChangingRequest", () => {
    it("accepts same-origin requests", async () => {
      const request = new Request("https://ospitefacile.test/api/auth/login", {
        method: "POST",
        headers: {
          origin: "https://ospitefacile.test",
        },
      });

      await expect(verifyStateChangingRequest(request)).resolves.toBe(true);
    });

    it("accepts requests with a valid csrf token", async () => {
      const token = await generateCsrfToken();
      const request = new Request("https://ospitefacile.test/api/auth/login", {
        method: "POST",
        headers: {
          "x-csrf-token": token,
        },
      });

      await expect(verifyStateChangingRequest(request)).resolves.toBe(true);
    });

    it("rejects cross-site requests without a token", async () => {
      const request = new Request("https://ospitefacile.test/api/auth/login", {
        method: "POST",
        headers: {
          origin: "https://attacker.test",
        },
      });

      await expect(verifyStateChangingRequest(request)).resolves.toBe(false);
    });
  });

  describe("createRateLimiter", () => {
    it("blocks requests over the configured threshold and resets after the window", () => {
      const limiter = createRateLimiter(1_000, 2);
      const nowSpy = jest.spyOn(Date, "now");

      nowSpy.mockReturnValue(1_000);
      expect(limiter.check("127.0.0.1").allowed).toBe(true);
      expect(limiter.check("127.0.0.1").allowed).toBe(true);
      expect(limiter.check("127.0.0.1").allowed).toBe(false);

      nowSpy.mockReturnValue(2_500);
      expect(limiter.check("127.0.0.1").allowed).toBe(true);

      nowSpy.mockRestore();
    });
  });

  describe("hashPassword", () => {
    it("hashes and verifies passwords", async () => {
      const passwordHash = await hashPassword("super-segreta-2026");

      await expect(verifyPassword("super-segreta-2026", passwordHash)).resolves.toBe(true);
      await expect(verifyPassword("password-sbagliata", passwordHash)).resolves.toBe(false);
    });
  });
});
