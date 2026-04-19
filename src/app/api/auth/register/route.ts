import { cookies } from "next/headers";
import { createSessionToken, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { email, password, name } = await request.json();

    if (!email || !password) {
      return Response.json({ error: "Email e password obbligatori" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return Response.json({ error: "Email già registrata" }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        email,
        name: name || null,
        passwordHash: hashPassword(password),
        role: "owner",
        planTier: "starter",
        trialEndsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    const token = createSessionToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: "owner",
      planTier: user.planTier,
      image: null,
    });

    const cookieStore = await cookies();
    cookieStore.set("ospite_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });

    return Response.json({ success: true, user: { id: user.id, email: user.email, name: user.name } });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
