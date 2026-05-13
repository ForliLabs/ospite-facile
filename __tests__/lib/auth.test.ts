jest.mock("next/headers", () => ({
  cookies: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  redirect: jest.fn(),
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    session: {
      findUnique: jest.fn(),
      delete: jest.fn(),
      create: jest.fn(),
    },
  },
}));

import { isLegacyPasswordHash, verifyPassword } from "@/lib/auth";

function createLegacyHash(password: string) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "ospite_salt_2025");
  let hash = 0;
  for (const byte of data) {
    hash = ((hash << 5) - hash + byte) | 0;
  }
  return Math.abs(hash).toString(36);
}

describe("auth", () => {
  it("detects legacy password hashes", () => {
    expect(isLegacyPasswordHash("legacyhash123")).toBe(true);
    expect(isLegacyPasswordHash("pbkdf2$sha256$1000$salt$hash")).toBe(false);
  });

  it("verifies legacy password hashes", async () => {
    const hash = createLegacyHash("legacy-password");

    await expect(verifyPassword("legacy-password", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });
});
