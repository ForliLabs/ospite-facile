import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { deleteUserData } from "@/lib/gdpr";
import { getSecurityHeaders, verifyStateChangingRequest } from "@/lib/security";

type DeleteRequestBody = {
  confirm?: boolean;
  confirmation?: string;
};

export async function DELETE(request: NextRequest) {
  try {
    if (!(await verifyStateChangingRequest(request))) {
      return NextResponse.json(
        { error: "Richiesta non valida" },
        {
          status: 403,
          headers: getSecurityHeaders(),
        }
      );
    }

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

    const body = (await request.json().catch(() => ({}))) as DeleteRequestBody;
    if (body.confirm !== true || body.confirmation !== "DELETE") {
      return NextResponse.json(
        {
          error: 'Conferma richiesta. Invia { "confirm": true, "confirmation": "DELETE" }.',
        },
        {
          status: 400,
          headers: getSecurityHeaders(),
        }
      );
    }

    const result = await deleteUserData(session.userId, true);
    return NextResponse.json(result, {
      headers: getSecurityHeaders(),
    });
  } catch {
    return NextResponse.json(
      {
        error: "Eliminazione dati non riuscita",
      },
      {
        status: 500,
        headers: getSecurityHeaders(),
      }
    );
  }
}
