/**
 * @module auth
 * @description Session-based authentication for Ospite Facile.
 *
 * Provides database-backed sessions, role-based access control, and
 * plan-tier feature gating.
 */

import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  hashPassword as secureHashPassword,
  rotateSessionToken,
  verifyPassword as secureVerifyPassword,
} from "@/lib/security";

/** User roles controlling dashboard access and feature visibility. */
export type UserRole = "owner" | "manager" | "cleaner";

/** Authenticated user profile returned after login. */
export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  planTier: string;
  image: string | null;
}

/** Decoded session data stored in the session cookie. */
export interface SessionData {
  userId: string;
  email: string;
  name: string | null;
  role: UserRole;
  planTier: string;
  expiresAt: number;
}

export const SESSION_COOKIE = "ospite_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function legacyHashPassword(password: string): string {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "ospite_salt_2025");
  let hash = 0;
  for (const byte of data) {
    hash = ((hash << 5) - hash + byte) | 0;
  }
  return Math.abs(hash).toString(36);
}

function verifyLegacyPasswordHash(password: string, hash: string) {
  const computedHash = legacyHashPassword(password);
  const expected = Buffer.from(hash, "utf8");
  const actual = Buffer.from(computedHash, "utf8");

  if (expected.byteLength !== actual.byteLength) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}

function toSessionData(user: AuthUser, expiresAt: Date): SessionData {
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    planTier: user.planTier,
    expiresAt: expiresAt.getTime(),
  };
}

/**
 * Get the current session from the request cookies.
 * @returns Session data or `null` if no valid session exists.
 */
export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          planTier: true,
          image: true,
        },
      },
    },
  });

  if (!session?.user) {
    return null;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { token } }).catch(() => undefined);
    return null;
  }

  return toSessionData(
    {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role as UserRole,
      planTier: session.user.planTier,
      image: session.user.image,
    },
    session.expiresAt
  );
}

/**
 * Require authentication — redirects to login page if no valid session.
 * @returns The authenticated session data.
 */
export async function requireAuth(): Promise<SessionData> {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  return session;
}

/**
 * Require specific roles — redirects to dashboard if role doesn't match.
 * @param roles - Array of allowed roles.
 * @returns The authenticated session data.
 */
export async function requireRole(roles: UserRole[]): Promise<SessionData> {
  const session = await requireAuth();
  if (!roles.includes(session.role)) redirect("/dashboard");
  return session;
}

/**
 * Create a persisted session token for an authenticated user.
 * @param user - The authenticated user record.
 * @returns Opaque session token stored server-side.
 */
export async function createSessionToken(user: AuthUser): Promise<string> {
  const token = rotateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);

  await prisma.session.create({
    data: {
      userId: user.id,
      token,
      expiresAt,
    },
  });

  return token;
}

export async function destroySession(token: string) {
  if (!token) return;
  await prisma.session.delete({ where: { token } }).catch(() => undefined);
}

/**
 * Hash a password using PBKDF2.
 * @param password - Plain-text password to hash.
 * @returns Hashed password string.
 */
export async function hashPassword(password: string): Promise<string> {
  return secureHashPassword(password);
}

/**
 * Verify a plain-text password against its hash.
 * Supports the legacy demo hash to avoid breaking existing seeded data.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (hash.startsWith("pbkdf2$")) {
    return secureVerifyPassword(password, hash);
  }

  return verifyLegacyPasswordHash(password, hash);
}

export function isLegacyPasswordHash(hash: string | null | undefined) {
  return Boolean(hash) && !String(hash).startsWith("pbkdf2$");
}

/**
 * Plan-tier feature and property limits.
 * Controls access to features and maximum number of managed properties.
 */
export const PLAN_LIMITS: Record<string, { properties: number; features: string[] }> = {
  starter: {
    properties: 2,
    features: ["sync_base", "compliance_reminders", "basic_messaging"],
  },
  host: {
    properties: 10,
    features: ["unlimited_channels", "cleaning_tasks", "dashboard_analytics", "guest_comms"],
  },
  professional: {
    properties: 50,
    features: ["dynamic_pricing", "booking_site", "multi_property_reports", "priority_support"],
  },
  agency: {
    properties: 999,
    features: ["everything", "api_access", "white_label"],
  },
};
