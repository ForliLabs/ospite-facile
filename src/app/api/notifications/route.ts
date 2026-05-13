import { getSession } from "@/lib/auth";
import { notificationService } from "@/lib/notifications";
import { verifyStateChangingRequest } from "@/lib/security";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    if (action === "stats") {
      return Response.json(await notificationService.getStats(session.userId));
    }

    if (action === "preferences") {
      return Response.json(await notificationService.getPreferences(session.userId));
    }

    const unreadOnly = searchParams.get("unread") === "true";
    const category = searchParams.get("category") as Parameters<typeof notificationService.getForUser>[1] extends { category?: infer C } ? C : never;
    const limit = parseInt(searchParams.get("limit") ?? "50", 10);

    const [notifications, stats] = await Promise.all([
      notificationService.getForUser(session.userId, {
        unreadOnly,
        category: category || undefined,
        limit,
      }),
      notificationService.getStats(session.userId),
    ]);

    return Response.json({
      notifications,
      stats,
    });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    if (!(await verifyStateChangingRequest(request))) {
      return Response.json({ error: "Richiesta non valida" }, { status: 403 });
    }

    const { action, notificationId, category, preference } = await request.json();

    if (action === "mark_read" && notificationId) {
      const success = await notificationService.markAsRead(session.userId, notificationId);
      return Response.json({ success });
    }

    if (action === "mark_all_read") {
      const count = await notificationService.markAllAsRead(session.userId);
      return Response.json({ markedRead: count });
    }

    if (action === "update_preference" && category && preference) {
      await notificationService.updatePreference(session.userId, category, preference);
      return Response.json({ success: true });
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
