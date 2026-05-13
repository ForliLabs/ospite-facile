import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_MAX_AGE, createSessionToken, hashPassword } from "@/lib/auth";
import { logger } from "@/lib/observability";
import { prisma } from "@/lib/prisma";
import { createRateLimiter, getClientIp, verifyStateChangingRequest } from "@/lib/security";
import { validate, z } from "@/lib/validation";

const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.email(),
  password: z.string().min(8).max(128),
});

const registrationRateLimiter = createRateLimiter(15 * 60 * 1000, 5);

export async function POST(request: Request) {
  try {
    if (!(await verifyStateChangingRequest(request))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const rateLimit = registrationRateLimiter.check(getClientIp(request));
    if (!rateLimit.allowed) {
      return Response.json({ error: "Troppi tentativi di registrazione. Riprova tra qualche minuto." }, { status: 429 });
    }

    const body = await request.json();
    const parsed = validate(registerSchema, body);

    if (!parsed.success) {
      return Response.json({ error: parsed.errors[0] }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return Response.json({ error: "Email già registrata" }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        email,
        name: parsed.data.name.trim(),
        passwordHash: await hashPassword(parsed.data.password),
        role: "owner",
        planTier: "starter",
        trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    const token = await createSessionToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: "owner",
      planTier: user.planTier,
      image: null,
    });

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_MAX_AGE,
      path: "/",
    });

    return Response.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    logger.error("auth.register.failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
