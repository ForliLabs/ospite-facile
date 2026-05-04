import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { generateCsrfToken, getSecurityHeaders } from "@/lib/security";

export async function GET(request: NextRequest) {
  void request.nextUrl.pathname;

  try {
    const token = await generateCsrfToken();

    return NextResponse.json(
      { token },
      {
        headers: getSecurityHeaders(),
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Impossibile generare il token CSRF" },
      {
        status: 500,
        headers: getSecurityHeaders(),
      }
    );
  }
}
