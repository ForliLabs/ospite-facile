import { getSession } from "@/lib/auth";
import { getDashboardOverview } from "@/lib/live-data";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const data = await getDashboardOverview(session.userId);
    return Response.json(data);
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
