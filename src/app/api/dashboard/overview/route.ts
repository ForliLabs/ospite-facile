import { getSession } from "@/lib/auth";
import { getDashboardOverview } from "@/lib/live-data";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  void request;

  try {
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json({ error: "Non autenticato" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Utente non trovato" }, { status: 404 });
    }

    const overview = await getDashboardOverview(user.id);
    return NextResponse.json(overview);
  } catch {
    return NextResponse.json({ error: "Errore interno" }, { status: 500 });
  }
}
