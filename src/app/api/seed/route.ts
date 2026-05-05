import { seedDatabase } from "@/lib/seed";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  void request;
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Seed disponibile solo in ambiente development" },
      { status: 403 }
    );
  }

  try {
    const summary = await seedDatabase();

    return NextResponse.json({
      success: true,
      summary,
      demoUser: {
        email: "demo@ospitefacile.it",
        password: "demo12345",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore interno" },
      { status: 500 }
    );
  }
}
