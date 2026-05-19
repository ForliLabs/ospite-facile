import { createHash, randomBytes } from "node:crypto";
import { hashPassword } from "@/lib/auth";
import { logger } from "@/lib/observability";
import { prisma } from "@/lib/prisma";

const PASSWORD_RESET_TTL_MS = 2 * 60 * 60 * 1000;
const PREVIEW_MODE_ENABLED =
  process.env.PASSWORD_RESET_PREVIEW_MODE === "true" || process.env.NODE_ENV !== "production";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function createResetToken() {
  return randomBytes(32).toString("base64url");
}

export interface PasswordResetPreview {
  previewUrl: string | null;
  expiresAt: Date | null;
}

export interface PasswordResetTokenState {
  tokenId: string;
  expiresAt: Date;
  user: {
    id: string;
    email: string;
    name: string | null;
  };
}

export async function createPasswordResetRequest(
  email: string,
  origin: string
): Promise<PasswordResetPreview> {
  const normalizedEmail = normalizeEmail(email);
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
    },
  });

  if (!user?.passwordHash) {
    logger.info("auth.password-reset.request.ignored", {
      email: normalizedEmail,
      reason: user ? "no-password" : "user-not-found",
    });
    return { previewUrl: null, expiresAt: null };
  }

  await prisma.passwordResetToken.deleteMany({
    where: {
      userId: user.id,
      OR: [{ usedAt: null }, { expiresAt: { lt: new Date() } }],
    },
  });

  const rawToken = createResetToken();
  const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashResetToken(rawToken),
      expiresAt,
    },
  });

  const resetUrl = `${origin}/auth/reset-password/${rawToken}`;
  logger.info("auth.password-reset.request.created", {
    userId: user.id,
    email: user.email,
    previewEnabled: PREVIEW_MODE_ENABLED,
    previewUrl: PREVIEW_MODE_ENABLED ? resetUrl : undefined,
  });

  return {
    previewUrl: PREVIEW_MODE_ENABLED ? resetUrl : null,
    expiresAt,
  };
}

export async function getPasswordResetTokenState(
  token: string
): Promise<PasswordResetTokenState | null> {
  if (!token) {
    return null;
  }

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return null;
  }

  return {
    tokenId: record.id,
    expiresAt: record.expiresAt,
    user: record.user,
  };
}

export type ResetPasswordResult =
  | { success: true }
  | { success: false; reason: "invalid" | "expired" };

export async function resetPasswordWithToken(
  token: string,
  nextPassword: string
): Promise<ResetPasswordResult> {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashResetToken(token) },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      usedAt: true,
    },
  });

  if (!record) {
    return { success: false, reason: "invalid" };
  }

  if (record.usedAt || record.expiresAt < new Date()) {
    return { success: false, reason: "expired" };
  }

  const passwordHash = await hashPassword(nextPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.session.deleteMany({
      where: { userId: record.userId },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.deleteMany({
      where: {
        userId: record.userId,
        id: { not: record.id },
      },
    }),
  ]);

  logger.info("auth.password-reset.completed", { userId: record.userId });
  return { success: true };
}
