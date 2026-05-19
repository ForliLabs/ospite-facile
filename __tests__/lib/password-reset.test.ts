const hashPasswordMock = jest.fn();
const loggerInfoMock = jest.fn();
const userFindUniqueMock = jest.fn();
const userUpdateMock = jest.fn();
const passwordResetDeleteManyMock = jest.fn();
const passwordResetCreateMock = jest.fn();
const passwordResetFindUniqueMock = jest.fn();
const passwordResetUpdateMock = jest.fn();
const sessionDeleteManyMock = jest.fn();
const transactionMock = jest.fn(async (operations: unknown[]) => Promise.all(operations as Promise<unknown>[]));

jest.mock("@/lib/auth", () => ({
  hashPassword: (...args: unknown[]) => hashPasswordMock(...args),
}));

jest.mock("@/lib/observability", () => ({
  logger: {
    info: (...args: unknown[]) => loggerInfoMock(...args),
    error: jest.fn(),
  },
}));

jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => userFindUniqueMock(...args),
      update: (...args: unknown[]) => userUpdateMock(...args),
    },
    passwordResetToken: {
      deleteMany: (...args: unknown[]) => passwordResetDeleteManyMock(...args),
      create: (...args: unknown[]) => passwordResetCreateMock(...args),
      findUnique: (...args: unknown[]) => passwordResetFindUniqueMock(...args),
      update: (...args: unknown[]) => passwordResetUpdateMock(...args),
    },
    session: {
      deleteMany: (...args: unknown[]) => sessionDeleteManyMock(...args),
    },
    $transaction: (...args: unknown[]) => transactionMock(...args),
  },
}));

import {
  createPasswordResetRequest,
  getPasswordResetTokenState,
  resetPasswordWithToken,
} from "@/lib/password-reset";

describe("password reset", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hashPasswordMock.mockResolvedValue("hashed-password-value");
    passwordResetDeleteManyMock.mockResolvedValue({ count: 1 });
    passwordResetCreateMock.mockResolvedValue({ id: "token-record" });
    userUpdateMock.mockResolvedValue({ id: "user-1" });
    sessionDeleteManyMock.mockResolvedValue({ count: 2 });
    passwordResetUpdateMock.mockResolvedValue({ id: "token-record" });
  });

  it("creates a password reset preview when a credentials user exists", async () => {
    userFindUniqueMock.mockResolvedValue({
      id: "user-1",
      email: "owner@example.com",
      name: "Owner",
      passwordHash: "pbkdf2$existing",
    });

    const result = await createPasswordResetRequest("OWNER@example.com", "https://ospitefacile.test");

    expect(result.previewUrl).toContain("https://ospitefacile.test/auth/reset-password/");
    expect(result.expiresAt).toBeInstanceOf(Date);
    expect(passwordResetCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-1",
          tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        }),
      })
    );
    expect(loggerInfoMock).toHaveBeenCalled();
  });

  it("returns null token state for invalid or expired tokens", async () => {
    passwordResetFindUniqueMock.mockResolvedValueOnce(null);
    await expect(getPasswordResetTokenState("missing-token")).resolves.toBeNull();

    passwordResetFindUniqueMock.mockResolvedValueOnce({
      id: "token-record",
      usedAt: null,
      expiresAt: new Date(Date.now() - 60_000),
      user: { id: "user-1", email: "owner@example.com", name: "Owner" },
    });
    await expect(getPasswordResetTokenState("expired-token")).resolves.toBeNull();
  });

  it("updates the password and invalidates sessions when resetting", async () => {
    passwordResetFindUniqueMock.mockResolvedValue({
      id: "token-record",
      userId: "user-1",
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });

    const result = await resetPasswordWithToken("valid-token", "NuovaPassword#2026");

    expect(result).toEqual({ success: true });
    expect(hashPasswordMock).toHaveBeenCalledWith("NuovaPassword#2026");
    expect(userUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user-1" },
        data: { passwordHash: "hashed-password-value" },
      })
    );
    expect(sessionDeleteManyMock).toHaveBeenCalledWith({ where: { userId: "user-1" } });
    expect(passwordResetUpdateMock).toHaveBeenCalled();
    expect(passwordResetDeleteManyMock).toHaveBeenCalled();
    expect(transactionMock).toHaveBeenCalled();
  });

  it("rejects expired tokens when completing the reset", async () => {
    passwordResetFindUniqueMock.mockResolvedValue({
      id: "token-record",
      userId: "user-1",
      usedAt: null,
      expiresAt: new Date(Date.now() - 60_000),
    });

    await expect(resetPasswordWithToken("expired-token", "NuovaPassword#2026")).resolves.toEqual({
      success: false,
      reason: "expired",
    });
  });
});
