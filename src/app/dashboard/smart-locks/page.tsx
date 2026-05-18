"use client";

import { useState, useEffect, useCallback } from "react";
import { DataTable, StatusBadge, TableSkeleton, type Column } from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import type {
  SmartLock,
  AccessEvent,
  LockAlert,
  LockProvider,
} from "@/lib/smart-locks";

const LOCK_PROVIDER_INFO: Record<LockProvider, { name: string; icon: string; country: string }> = {
  nuki: { name: "Nuki", icon: "🔐", country: "EU/Italia" },
  yale: { name: "Yale", icon: "🔒", country: "Globale" },
  august: { name: "August", icon: "🔓", country: "USA/EU" },
  ttlock: { name: "TTLock", icon: "🗝️", country: "Globale" },
  generic: { name: "Generico", icon: "🔑", country: "-" },
};

const LOCK_STATUS_LABELS: Record<string, string> = {
  locked: "Bloccata",
  unlocked: "Sbloccata",
  jammed: "Inceppata",
  offline: "Offline",
  unknown: "Sconosciuto",
};

const LOCK_STATUS_VARIANTS: Record<string, "success" | "warning" | "error" | "neutral"> = {
  locked: "success",
  unlocked: "warning",
  jammed: "error",
  offline: "neutral",
  unknown: "neutral",
};

interface LockData {
  locks: SmartLock[];
  stats: {
    totalLocks: number;
    onlineLocks: number;
    activeCodes: number;
    unacknowledgedAlerts: number;
  };
}

type AccessRow = Record<string, unknown> & {
  id: string;
  eventType: string;
  eventLabel: string;
  lockLabel: string;
  timestampLabel: string;
  details: string;
};

const accessColumns: Column<AccessRow>[] = [
  { key: "eventLabel", header: "Evento", sortable: true },
  { key: "lockLabel", header: "Serratura", sortable: true },
  { key: "timestampLabel", header: "Data/Ora", sortable: true },
  { key: "details", header: "Dettagli", sortable: true },
];

function getEventLabel(eventType: AccessEvent["eventType"]) {
  if (eventType === "lock") return "🔒 lock";
  if (eventType === "unlock") return "🔓 unlock";
  if (eventType === "code_used") return "🔑 code_used";
  if (eventType === "code_failed") return "❌ code_failed";
  return `⚡ ${eventType}`;
}

export default function SmartLocksPage() {
  const [data, setData] = useState<LockData | null>(null);
  const [events, setEvents] = useState<AccessEvent[]>([]);
  const [alerts, setAlerts] = useState<LockAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddLock, setShowAddLock] = useState(false);
  const [confirmLockAction, setConfirmLockAction] = useState<{ lockId: string; lockName: string; action: string; label: string } | null>(null);
  const [loadingActions, setLoadingActions] = useState<Set<string>>(new Set());
  const { pushToast } = useToast();
  const [newLock, setNewLock] = useState({
    propertyId: "",
    provider: "nuki" as LockProvider,
    externalId: "",
    name: "",
    location: "main_door",
  });

  const fetchData = useCallback(async () => {
    try {
      const [locksRes, eventsRes, alertsRes] = await Promise.all([
        fetch("/api/smart-locks"),
        fetch("/api/smart-locks?action=events"),
        fetch("/api/smart-locks?action=alerts"),
      ]);
      setData(await locksRes.json());
      setEvents(await eventsRes.json());
      setAlerts(await alertsRes.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchData]);

  const handleAction = async (action: string, params: Record<string, unknown> = {}) => {
    const actionKey = `${action}:${(params.lockId as string) ?? (params.alertId as string) ?? ""}`;
    setLoadingActions((prev) => new Set(prev).add(actionKey));
    try {
      const res = await fetch("/api/smart-locks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...params }),
      });
      if (res.ok) {
        const actionLabels: Record<string, string> = {
          lock: "Serratura bloccata",
          unlock: "Serratura sbloccata",
          add_lock: "Serratura aggiunta",
          acknowledge_alert: "Avviso confermato",
        };
        pushToast({ title: actionLabels[action] ?? "Operazione completata", variant: "success" });
      } else {
        pushToast({ title: "Operazione fallita", description: "Riprova tra qualche istante.", variant: "error" });
      }
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
    } finally {
      setLoadingActions((prev) => {
        const next = new Set(prev);
        next.delete(actionKey);
        return next;
      });
      setConfirmLockAction(null);
      fetchData();
    }
  };

  const addLock = async () => {
    await handleAction("add_lock", newLock);
    setShowAddLock(false);
    setNewLock({ propertyId: "", provider: "nuki", externalId: "", name: "", location: "main_door" });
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
  const accessRows: AccessRow[] = events.slice(0, 20).map((event) => ({
    id: event.id,
    eventType: event.eventType,
    eventLabel: getEventLabel(event.eventType),
    lockLabel: `${event.lockId.slice(0, 12)}...`,
    timestampLabel: new Date(event.timestamp).toLocaleString("it-IT"),
    details: event.details ?? "—",
  }));

  return (
    <div className="p-6 space-y-8">
      <Breadcrumbs items={[{ label: "Integrazioni", href: "/dashboard/integrations" }, { label: "Smart Lock" }]} />

      <ConfirmDialog
        open={!!confirmLockAction}
        onClose={() => setConfirmLockAction(null)}
        onConfirm={() => confirmLockAction && handleAction(confirmLockAction.action, { lockId: confirmLockAction.lockId })}
        title={`${confirmLockAction?.label ?? "Conferma"} "${confirmLockAction?.lockName ?? ""}"`}
        description={
          confirmLockAction?.action === "unlock"
            ? "Vuoi davvero sbloccare questa serratura? L'accesso fisico sarà immediatamente consentito."
            : "Vuoi davvero bloccare questa serratura? L'accesso fisico verrà impedito."
        }
        confirmLabel={confirmLockAction?.label ? `${confirmLockAction.label} serratura` : "Conferma"}
        variant="warning"
        loading={confirmLockAction ? loadingActions.has(`${confirmLockAction.action}:${confirmLockAction.lockId}`) : false}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">🔐 Smart Lock</h1>
          <p className="text-gray-600 mt-1">Gestione serrature intelligenti e codici accesso ospiti</p>
        </div>
        <button
          onClick={() => setShowAddLock(true)}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
        >
          + Aggiungi Serratura
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-gray-500">Serrature totali</p>
          <p className="text-2xl font-bold">{stats?.totalLocks ?? 0}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-gray-500">Online</p>
          <p className="text-2xl font-bold text-green-600">{stats?.onlineLocks ?? 0}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-gray-500">Codici attivi</p>
          <p className="text-2xl font-bold text-blue-600">{stats?.activeCodes ?? 0}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-gray-500">Avvisi</p>
          <p className="text-2xl font-bold text-orange-600">{stats?.unacknowledgedAlerts ?? 0}</p>
        </div>
      </div>

      {showAddLock && (
        <div className="bg-white rounded-lg border p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Nuova Serratura</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
              <input
                type="text"
                value={newLock.name}
                onChange={(e) => setNewLock((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="Es. Porta principale"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Provider</label>
              <select
                value={newLock.provider}
                onChange={(e) => setNewLock((prev) => ({ ...prev, provider: e.target.value as LockProvider }))}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              >
                {Object.entries(LOCK_PROVIDER_INFO).map(([key, info]) => (
                  <option key={key} value={key}>{info.icon} {info.name} ({info.country})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ID Esterno</label>
              <input
                type="text"
                value={newLock.externalId}
                onChange={(e) => setNewLock((prev) => ({ ...prev, externalId: e.target.value }))}
                placeholder="ID dalla API del provider"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Posizione</label>
              <select
                value={newLock.location}
                onChange={(e) => setNewLock((prev) => ({ ...prev, location: e.target.value }))}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              >
                <option value="main_door">Porta principale</option>
                <option value="apartment">Appartamento</option>
                <option value="building_entrance">Ingresso palazzo</option>
                <option value="garage">Garage</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={addLock} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">
              Aggiungi
            </button>
            <button onClick={() => setShowAddLock(false)} className="px-4 py-2 text-gray-600 text-sm hover:text-gray-800">
              Annulla
            </button>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold mb-4">Serrature</h2>
        {!data?.locks.length ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed">
            <span className="text-4xl">🔑</span>
            <p className="text-gray-500 mt-2">Nessuna serratura configurata</p>
            <p className="text-sm text-gray-400 mt-1">Aggiungi una serratura smart per gestire l&apos;accesso degli ospiti</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.locks.map((lock) => (
              <div key={lock.id} className="bg-white rounded-lg border p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3 gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{LOCK_PROVIDER_INFO[lock.provider]?.icon ?? "🔒"}</span>
                    <div>
                      <h3 className="font-medium text-sm">{lock.name}</h3>
                      <p className="text-xs text-gray-500">{LOCK_PROVIDER_INFO[lock.provider]?.name}</p>
                    </div>
                  </div>
                  <StatusBadge label={LOCK_STATUS_LABELS[lock.status]} variant={LOCK_STATUS_VARIANTS[lock.status]} dot />
                </div>

                <div className="space-y-2 text-xs text-gray-500 mb-3">
                  <div className="flex justify-between">
                    <span>Batteria</span>
                    <span className={lock.batteryLevel <= 20 ? "text-red-600 font-medium" : ""}>
                      {lock.batteryLevel}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full ${
                        lock.batteryLevel > 50 ? "bg-green-500" :
                        lock.batteryLevel > 20 ? "bg-yellow-500" : "bg-red-500"
                      }`}
                      style={{ width: `${lock.batteryLevel}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Online</span>
                    <StatusBadge label={lock.isOnline ? "Online" : "Offline"} variant={lock.isOnline ? "success" : "error"} />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const action = lock.status === "locked" ? "unlock" : "lock";
                      if (action === "unlock") {
                        setConfirmLockAction({ lockId: lock.id, lockName: lock.name, action, label: "Sblocca" });
                      } else {
                        handleAction(action, { lockId: lock.id });
                      }
                    }}
                    className={`flex-1 px-3 py-1.5 rounded text-xs font-medium ${
                      lock.status === "locked"
                        ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                        : "bg-green-100 text-green-700 hover:bg-green-200"
                    }`}
                  >
                    {lock.status === "locked" ? "🔓 Sblocca" : "🔒 Blocca"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {alerts.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-4">⚠️ Avvisi</h2>
          <div className="space-y-2">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`bg-white rounded-lg border-l-4 p-3 flex items-center justify-between ${
                  alert.severity === "critical" ? "border-l-red-500" :
                  alert.severity === "warning" ? "border-l-yellow-500" : "border-l-blue-500"
                }`}
              >
                <div>
                  <p className="text-sm font-medium">{alert.message}</p>
                  <p className="text-xs text-gray-500">{new Date(alert.createdAt).toLocaleString("it-IT")}</p>
                </div>
                {!alert.acknowledged && (
                  <button
                    onClick={() => handleAction("acknowledge_alert", { alertId: alert.id })}
                    className="text-xs text-gray-500 hover:text-gray-700"
                  >
                    ✓ Conferma
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">📋 Log Accessi</h2>
        <DataTable<AccessRow>
          columns={accessColumns}
          data={accessRows}
          rowKey={(row) => row.id}
          searchable
          searchPlaceholder="Cerca eventi accesso..."
          emptyMessage="Nessun evento registrato."
        />
      </section>
    </div>
  );
}
