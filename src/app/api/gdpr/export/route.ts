import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { exportUserData } from "@/lib/gdpr";
import { getSecurityHeaders } from "@/lib/security";

export async function GET(request: NextRequest) {
  void request.nextUrl.search;

  try {
    const session = await getSession();
    if (!session?.userId) {
      return NextResponse.json(
        { error: "Non autenticato" },
        {
          status: 401,
          headers: getSecurityHeaders(),
        }
      );
    }

    const exportedData = await exportUserData(session.userId);

    return NextResponse.json(exportedData, {
      headers: {
        ...getSecurityHeaders(),
        "Content-Disposition": `attachment; filename="gdpr-export-${session.userId}.json"`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Esportazione dati non riuscita",
      },
      {
        status: 500,
        headers: getSecurityHeaders(),
      }
    );
  }
}
