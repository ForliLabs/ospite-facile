/**
 * @module auth
 * @description Session-based authentication for Ospite Facile.
 *
 * Provides cookie-based session management with base64-encoded tokens,
 * role-based access control (owner/manager/cleaner), and plan-tier
 * feature gating (starter/host/professional/agency).
 *
 * @remarks
 * **MVP implementation** — uses simple hash for passwords and base64
 * for session tokens. Production should migrate to bcrypt + signed JWTs
 * or Auth.js/NextAuth.
 *
 * @example
 * ```ts
 * // In a server component or API route:
 * const session = await requireAuth(); // redirects to /auth/login if unauthenticated
 * const { userId, role, planTier } = session;
 *
 * // Restrict to specific roles:
 * const session = await requireRole(["owner", "manager"]);
 * ```
 */

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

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

const SESSION_COOKIE = "ospite_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/**
 * Encode session data into a base64 cookie token.
 * @param data - Session payload to encode.
 * @returns Base64-encoded JSON string.
 */
export function encodeSession(data: SessionData): string {
  return Buffer.from(JSON.stringify(data)).toString("base64");
}

/**
 * Decode and validate a session token.
 * @param token - Base64-encoded session string from cookie.
 * @returns Decoded session data, or `null` if expired/invalid.
 */
export function decodeSession(token: string): SessionData | null {
  try {
    const data = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    if (data.expiresAt < Date.now()) return null;
    return data as SessionData;
  } catch {
    return null;
  }
}

/**
 * Get the current session from the request cookies.
 * @returns Session data or `null` if no valid session exists.
 */
export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return decodeSession(token);
}

/**
 * Require authentication — redirects to login page if no valid session.
 * @returns The authenticated session data.
 * @throws Redirects to `/auth/login` via Next.js `redirect()`.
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
 * Create a session token for an authenticated user.
 * @param user - The authenticated user record.
 * @returns Base64-encoded session token (valid for 30 days).
 */
export function createSessionToken(user: AuthUser): string {
  const session: SessionData = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    planTier: user.planTier,
    expiresAt: Date.now() + SESSION_MAX_AGE * 1000,
  };
  return encodeSession(session);
}

/**
 * Hash a password using a simple deterministic hash.
 * @param password - Plain-text password to hash.
 * @returns Hashed password string (base-36).
 * @remarks **MVP only** — production should use bcrypt or Argon2.
 */
export function hashPassword(password: string): string {
  // Simple hash for MVP — production would use bcrypt
  const encoder = new TextEncoder();
  const data = encoder.encode(password + "ospite_salt_2025");
  let hash = 0;
  for (const byte of data) {
    hash = ((hash << 5) - hash + byte) | 0;
  }
  return Math.abs(hash).toString(36);
}

/**
 * Verify a plain-text password against its hash.
 * @param password - Plain-text password to check.
 * @param hash - Previously hashed password to compare against.
 * @returns `true` if the password matches.
 */
export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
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
