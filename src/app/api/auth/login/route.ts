import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
  hashPassword,
  isLegacyPasswordHash,
  verifyPassword,
} from "@/lib/auth";
import { logger } from "@/lib/observability";
import { prisma } from "@/lib/prisma";
import { createRateLimiter, getClientIp, verifyStateChangingRequest } from "@/lib/security";
import { loginSchema, validate } from "@/lib/validation";

const authRateLimiter = createRateLimiter(15 * 60 * 1000, 10);

export async function POST(request: Request) {
  try {
    if (!(await verifyStateChangingRequest(request))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const rateLimit = authRateLimiter.check(getClientIp(request));
    if (!rateLimit.allowed) {
      return Response.json({ error: "Troppi tentativi di accesso. Riprova tra qualche minuto." }, { status: 429 });
    }

    const body = await request.json();
    const parsed = validate(loginSchema, body);

    if (!parsed.success) {
      return Response.json({ error: parsed.errors[0] }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const { password } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      return Response.json({ error: "Credenziali non valide" }, { status: 401 });
    }

    const isValidPassword = await verifyPassword(password, user.passwordHash);
    if (!isValidPassword) {
      return Response.json({ error: "Credenziali non valide" }, { status: 401 });
    }

    if (isLegacyPasswordHash(user.passwordHash)) {
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(password) },
      });
    }

    const token = await createSessionToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as "owner" | "manager" | "cleaner",
      planTier: user.planTier,
      image: user.image,
    });

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MAX_AGE,
      path: "/",
    });

    return Response.json({
      success: true,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  } catch (error) {
    logger.error("auth.login.failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
