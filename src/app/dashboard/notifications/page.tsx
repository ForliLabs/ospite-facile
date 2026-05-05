"use client";

import { useState, useEffect, useCallback } from "react";
import { StatusBadge, TableSkeleton } from "@/components/ui";
import type { Notification, NotificationStats, NotificationCategory } from "@/lib/notifications";

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  booking: "Prenotazioni",
  cleaning: "Pulizie",
  compliance: "Compliance",
  communication: "Comunicazioni",
  maintenance: "Manutenzione",
  review: "Recensioni",
  inventory: "Scorte",
  billing: "Fatturazione",
  system: "Sistema",
};

const CATEGORY_ICONS: Record<NotificationCategory, string> = {
  booking: "📅",
  cleaning: "🧹",
  compliance: "✅",
  communication: "💬",
  maintenance: "🔧",
  review: "⭐",
  inventory: "📦",
  billing: "💳",
  system: "⚙️",
};

interface NotificationData {
  notifications: Notification[];
  stats: NotificationStats;
}

const priorityBorders: Record<string, string> = {
  low: "border-l-gray-300",
  normal: "border-l-blue-400",
  high: "border-l-orange-400",
  urgent: "border-l-red-500",
};

const priorityVariants: Record<string, "neutral" | "info" | "warning" | "error"> = {
  low: "neutral",
  normal: "info",
  high: "warning",
  urgent: "error",
};

const priorityLabels: Record<string, string> = {
  low: "Bassa",
  normal: "Normale",
  high: "Alta",
  urgent: "Urgente",
};

export default function NotificationsPage() {
  const [data, setData] = useState<NotificationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<NotificationCategory | "">("");
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filter) params.set("category", filter);
      if (showUnreadOnly) params.set("unread", "true");
      const res = await fetch(`/api/notifications?${params}`);
      setData(await res.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [filter, showUnreadOnly]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const markAsRead = async (id: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_read", notificationId: id }),
    });
    fetchData();
  };

  const markAllAsRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_all_read" }),
    });
    fetchData();
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <div className="h-8 w-1/3 animate-pulse rounded bg-gray-200" />
        <TableSkeleton rows={6} cols={4} />
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">🔔 Notifiche</h1>
          <p className="text-gray-600 mt-1">
            {stats?.unread ?? 0} non lette su {stats?.total ?? 0} totali
          </p>
        </div>
        <button
          onClick={markAllAsRead}
          className="px-4 py-2 text-sm text-indigo-600 hover:text-indigo-800 border border-indigo-200 rounded-lg hover:bg-indigo-50"
        >
          ✓ Segna tutte come lette
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter("")}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
            filter === "" ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Tutte
        </button>
        {(Object.entries(CATEGORY_LABELS) as [NotificationCategory, string][]).map(([cat, label]) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              filter === cat ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {CATEGORY_ICONS[cat]} {label}
            {stats && stats.byCategory[cat] > 0 && (
              <span className="ml-1 px-1.5 py-0.5 bg-red-100 text-red-700 rounded-full">
                {stats.byCategory[cat]}
              </span>
            )}
          </button>
        ))}
        <label className="flex items-center gap-1.5 ml-4 text-xs text-gray-600">
          <input
            type="checkbox"
            checked={showUnreadOnly}
            onChange={(e) => setShowUnreadOnly(e.target.checked)}
            className="rounded"
          />
          Solo non lette
        </label>
      </div>

      {!data?.notifications.length ? (
        <div className="text-center py-12">
          <span className="text-4xl">📭</span>
          <p className="text-gray-500 mt-2">Nessuna notifica</p>
        </div>
      ) : (
        <div className="space-y-2">
          {data.notifications.map((notif) => (
            <div
              key={notif.id}
              className={`bg-white rounded-lg border-l-4 border shadow-sm p-4 ${priorityBorders[notif.priority]} ${
                !notif.read ? "bg-blue-50/30" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="text-xl">{CATEGORY_ICONS[notif.category]}</span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`text-sm ${notif.read ? "text-gray-700" : "font-semibold text-gray-900"}`}>
                        {notif.title}
                      </h3>
                      <StatusBadge label={priorityLabels[notif.priority]} variant={priorityVariants[notif.priority]} dot />
                    </div>
                    <p className="text-sm text-gray-600 mt-0.5">{notif.body}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      <span>{CATEGORY_LABELS[notif.category]}</span>
                      <span>{new Date(notif.createdAt).toLocaleString("it-IT")}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {notif.actionUrl && (
                    <a
                      href={notif.actionUrl}
                      className="text-xs text-indigo-600 hover:text-indigo-800"
                    >
                      Vedi →
                    </a>
                  )}
                  {!notif.read && (
                    <button
                      onClick={() => markAsRead(notif.id)}
                      className="text-xs text-gray-400 hover:text-gray-600"
                    >
                      ✓
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
