import { getSession } from "@/lib/auth";
import { notificationService } from "@/lib/notifications";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return Response.json({ error: "Non autenticato" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    if (action === "stats") {
      return Response.json(notificationService.getStats(session.userId));
    }

    if (action === "preferences") {
      return Response.json(notificationService.getPreferences(session.userId));
    }

    const unreadOnly = searchParams.get("unread") === "true";
    const category = searchParams.get("category") as Parameters<typeof notificationService.getForUser>[1] extends { category?: infer C } ? C : never;
    const limit = parseInt(searchParams.get("limit") ?? "50", 10);

    const notifications = notificationService.getForUser(session.userId, {
      unreadOnly,
      category: category || undefined,
      limit,
    });

    return Response.json({
      notifications,
      stats: notificationService.getStats(session.userId),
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

    const { action, notificationId, category, preference } = await request.json();

    if (action === "mark_read" && notificationId) {
      const success = notificationService.markAsRead(notificationId);
      return Response.json({ success });
    }

    if (action === "mark_all_read") {
      const count = notificationService.markAllAsRead(session.userId);
      return Response.json({ markedRead: count });
    }

    if (action === "update_preference" && category && preference) {
      notificationService.updatePreference(session.userId, category, preference);
      return Response.json({ success: true });
    }

    return Response.json({ error: "Azione non valida" }, { status: 400 });
  } catch {
    return Response.json({ error: "Errore interno" }, { status: 500 });
  }
}
