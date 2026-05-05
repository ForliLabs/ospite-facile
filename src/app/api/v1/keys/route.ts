import { getSession } from "@/lib/auth";
import { generateApiKey, getUserApiKeys, revokeApiKey, type ApiPermission } from "@/lib/api-gateway";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    return Response.json(await getUserApiKeys(session.userId));
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { name, permissions } = await request.json() as {
      name: string;
      permissions: ApiPermission[];
    };

    if (!name) {
      return Response.json({ error: "name è obbligatorio" }, { status: 400 });
    }

    const apiKey = await generateApiKey(session.userId, name, permissions ?? []);
    return Response.json(apiKey, { status: 201 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { keyId } = await request.json();
    const success = await revokeApiKey(keyId, session.userId);
    return Response.json({ success });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
