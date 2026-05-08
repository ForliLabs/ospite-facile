"use client";

import { useCallback, useEffect, useState } from "react";
import { EmptyState, ErrorState } from "@/components/ui-states";
import { StatusBadge, TableSkeleton } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import type { Notification, NotificationCategory, NotificationStats } from "@/lib/notifications";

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
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<NotificationCategory | "">("");
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const { pushToast } = useToast();

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filter) params.set("category", filter);
      if (showUnreadOnly) params.set("unread", "true");
      const res = await fetch(`/api/notifications?${params}`);
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error ?? "Impossibile recuperare le notifiche.");
      }
      setData(payload);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Errore inatteso.");
    } finally {
      setLoading(false);
    }
  }, [filter, showUnreadOnly]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchData]);

  const markAsRead = async (id: string) => {
    setBusyId(id);
    const previous = data;
    setData((current) =>
      current
        ? {
            ...current,
            notifications: current.notifications.map((notification) =>
              notification.id === id ? { ...notification, read: true, readAt: new Date().toISOString() } : notification
            ),
            stats: {
              ...current.stats,
              unread: Math.max(0, current.stats.unread - 1),
            },
          }
        : current
    );

    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_read", notificationId: id }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Impossibile aggiornare la notifica.");
      }
      pushToast({ title: "Notifica segnata come letta", variant: "success" });
    } catch (markError) {
      setData(previous);
      pushToast({
        title: "Aggiornamento non riuscito",
        description: markError instanceof Error ? markError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const markAllAsRead = async () => {
    setMarkingAll(true);
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Impossibile aggiornare le notifiche.");
      }
      pushToast({ title: "Tutte le notifiche sono state lette", variant: "success" });
      await fetchData();
    } catch (markError) {
      pushToast({
        title: "Aggiornamento non riuscito",
        description: markError instanceof Error ? markError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setMarkingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-1/3 animate-pulse rounded bg-gray-200" />
        <TableSkeleton rows={6} cols={4} />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void fetchData()} />;
  }

  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">🔔 Notifiche</h1>
          <p className="mt-1 text-gray-600">
            {stats?.unread ?? 0} non lette su {stats?.total ?? 0} totali
          </p>
        </div>
        <button
          onClick={markAllAsRead}
          disabled={markingAll || !stats?.unread}
          className="rounded-2xl border border-indigo-200 px-4 py-2 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50 hover:text-indigo-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {markingAll ? "Aggiorno..." : "✓ Segna tutte come lette"}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter("")}
          className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            filter === "" ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Tutte
        </button>
        {(Object.entries(CATEGORY_LABELS) as [NotificationCategory, string][]).map(([cat, label]) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              filter === cat ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {CATEGORY_ICONS[cat]} {label}
            {stats && stats.byCategory[cat] > 0 ? (
              <span className="ml-1 rounded-full bg-red-100 px-1.5 py-0.5 text-red-700">
                {stats.byCategory[cat]}
              </span>
            ) : null}
          </button>
        ))}
        <label className="ml-1 flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs text-gray-600 ring-1 ring-slate-200">
          <input
            type="checkbox"
            checked={showUnreadOnly}
            onChange={(event) => setShowUnreadOnly(event.target.checked)}
            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          Solo non lette
        </label>
      </div>

      {!data?.notifications.length ? (
        <EmptyState
          icon="📭"
          title="Nessuna notifica"
          description="Quando arriveranno nuove attività, aggiornamenti o alert le troverai qui." 
        />
      ) : (
        <div className="space-y-3">
          {data.notifications.map((notif) => {
            const isBusy = busyId === notif.id;
            return (
              <div
                key={notif.id}
                className={`rounded-2xl border-l-4 border bg-white p-4 shadow-sm ${priorityBorders[notif.priority]} ${
                  !notif.read ? "bg-blue-50/30" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="text-xl" aria-hidden="true">{CATEGORY_ICONS[notif.category]}</span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className={`text-sm ${notif.read ? "text-gray-700" : "font-semibold text-gray-900"}`}>
                          {notif.title}
                        </h3>
                        <StatusBadge label={priorityLabels[notif.priority]} variant={priorityVariants[notif.priority]} dot />
                      </div>
                      <p className="mt-0.5 text-sm text-gray-600">{notif.body}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-400">
                        <span>{CATEGORY_LABELS[notif.category]}</span>
                        <span>{new Date(notif.createdAt).toLocaleString("it-IT")}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {notif.actionUrl ? (
                      <a
                        href={notif.actionUrl}
                        className="rounded-full px-3 py-1.5 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50 hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        Vedi →
                      </a>
                    ) : null}
                    {!notif.read ? (
                      <button
                        onClick={() => void markAsRead(notif.id)}
                        disabled={isBusy}
                        className="rounded-full px-3 py-1.5 text-xs font-medium text-gray-500 transition hover:bg-slate-100 hover:text-gray-700 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      >
                        {isBusy ? "..." : "✓ Letta"}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
