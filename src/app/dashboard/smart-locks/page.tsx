"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LOCK_PROVIDER_INFO,
  LOCK_STATUS_LABELS,
  LOCK_STATUS_COLORS,
  type SmartLock,
  type AccessCode,
  type AccessEvent,
  type LockAlert,
  type LockProvider,
} from "@/lib/smart-locks";

interface LockData {
  locks: SmartLock[];
  stats: {
    totalLocks: number;
    onlineLocks: number;
    activeCodes: number;
    unacknowledgedAlerts: number;
  };
}

export default function SmartLocksPage() {
  const [data, setData] = useState<LockData | null>(null);
  const [events, setEvents] = useState<AccessEvent[]>([]);
  const [alerts, setAlerts] = useState<LockAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddLock, setShowAddLock] = useState(false);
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

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = async (action: string, params: Record<string, unknown> = {}) => {
    await fetch("/api/smart-locks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...params }),
    });
    fetchData();
  };

  const addLock = async () => {
    await handleAction("add_lock", newLock);
    setShowAddLock(false);
    setNewLock({ propertyId: "", provider: "nuki", externalId: "", name: "", location: "main_door" });
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-32 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="p-6 space-y-8">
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

      {/* Stats */}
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

      {/* Add Lock Form */}
      {showAddLock && (
        <div className="bg-white rounded-lg border p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Nuova Serratura</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
              <input
                type="text"
                value={newLock.name}
                onChange={(e) => setNewLock(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Es. Porta principale"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Provider</label>
              <select
                value={newLock.provider}
                onChange={(e) => setNewLock(prev => ({ ...prev, provider: e.target.value as LockProvider }))}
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
                onChange={(e) => setNewLock(prev => ({ ...prev, externalId: e.target.value }))}
                placeholder="ID dalla API del provider"
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Posizione</label>
              <select
                value={newLock.location}
                onChange={(e) => setNewLock(prev => ({ ...prev, location: e.target.value }))}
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

      {/* Lock List */}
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
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{LOCK_PROVIDER_INFO[lock.provider]?.icon ?? '🔒'}</span>
                    <div>
                      <h3 className="font-medium text-sm">{lock.name}</h3>
                      <p className="text-xs text-gray-500">{LOCK_PROVIDER_INFO[lock.provider]?.name}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs ${LOCK_STATUS_COLORS[lock.status]}`}>
                    {LOCK_STATUS_LABELS[lock.status]}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-gray-500 mb-3">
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
                  <div className="flex justify-between">
                    <span>Online</span>
                    <span className={lock.isOnline ? "text-green-600" : "text-red-600"}>
                      {lock.isOnline ? "Sì" : "No"}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleAction(lock.status === "locked" ? "unlock" : "lock", { lockId: lock.id })}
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

      {/* Alerts */}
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

      {/* Access Log */}
      <div>
        <h2 className="text-lg font-semibold mb-4">📋 Log Accessi</h2>
        {events.length === 0 ? (
          <p className="text-gray-500 text-sm">Nessun evento registrato</p>
        ) : (
          <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Evento</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Serratura</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Data/Ora</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Dettagli</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {events.slice(0, 20).map((event) => (
                  <tr key={event.id}>
                    <td className="px-4 py-3 text-sm">
                      {event.eventType === "lock" ? "🔒" :
                       event.eventType === "unlock" ? "🔓" :
                       event.eventType === "code_used" ? "🔑" :
                       event.eventType === "code_failed" ? "❌" : "⚡"} {event.eventType}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-xs">{event.lockId.slice(0, 12)}...</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(event.timestamp).toLocaleString("it-IT")}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{event.details ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
