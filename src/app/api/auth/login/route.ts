import { cookies } from "next/headers";
import { createSessionToken, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return Response.json({ error: "Email e password obbligatori" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      return Response.json({ error: "Credenziali non valide" }, { status: 401 });
    }

    const hash = hashPassword(password);
    if (hash !== user.passwordHash) {
      return Response.json({ error: "Credenziali non valide" }, { status: 401 });
    }

    const token = createSessionToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as "owner" | "manager" | "cleaner",
      planTier: user.planTier,
      image: user.image,
    });

    const cookieStore = await cookies();
    cookieStore.set("ospite_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });

    return Response.json({ success: true, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
