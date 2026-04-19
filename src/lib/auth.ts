import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// Simplified auth for MVP — production would use Auth.js/NextAuth
// Supports email/password + Google OAuth + SPID (future)

export type UserRole = "owner" | "manager" | "cleaner";

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
  planTier: string;
  image: string | null;
}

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

export function encodeSession(data: SessionData): string {
  return Buffer.from(JSON.stringify(data)).toString("base64");
}

export function decodeSession(token: string): SessionData | null {
  try {
    const data = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
    if (data.expiresAt < Date.now()) return null;
    return data as SessionData;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return decodeSession(token);
}

export async function requireAuth(): Promise<SessionData> {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  return session;
}

export async function requireRole(roles: UserRole[]): Promise<SessionData> {
  const session = await requireAuth();
  if (!roles.includes(session.role)) redirect("/dashboard");
  return session;
}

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

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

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
