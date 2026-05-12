"use client";

import { useState, useEffect, useCallback } from "react";
import type { IntegrationHealthStatus, DeadLetterEntry } from "@/lib/integration-bus";
import { EmptyState, ErrorState } from "@/components/ui-states";

interface IntegrationData {
  integrations: IntegrationHealthStatus[];
  deadLetterQueue: {
    total: number;
    pending: number;
    entries: DeadLetterEntry[];
  };
}

const statusColors: Record<string, string> = {
  healthy: "bg-green-100 text-green-800",
  degraded: "bg-yellow-100 text-yellow-800",
  down: "bg-red-100 text-red-800",
  unconfigured: "bg-gray-100 text-gray-600",
};

const statusLabels: Record<string, string> = {
  healthy: "Operativo",
  degraded: "Degradato",
  down: "Non disponibile",
  unconfigured: "Non configurato",
};

const providerLabels: Record<string, string> = {
  stripe: "Stripe (Pagamenti)",
  resend: "Resend (Email)",
  twilio: "Twilio (WhatsApp)",
  alloggiati: "Alloggiati Web",
  generic_http: "HTTP Generico",
};

export default function IntegrationsPage() {
  const [data, setData] = useState<IntegrationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyEntryId, setBusyEntryId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setError(null);
    try {
      const response = await fetch("/api/integrations");
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile caricare le integrazioni.");
      }
      setData(payload as IntegrationData);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Errore inatteso.");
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

  const resolveEntry = async (id: string) => {
    setBusyEntryId(id);
    setError(null);
    try {
      const response = await fetch("/api/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deadLetterId: id, action: "resolve" }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile aggiornare la coda errori.");
      }
      await fetchData();
    } catch (resolveError) {
      setError(resolveError instanceof Error ? resolveError.message : "Errore inatteso.");
    } finally {
      setBusyEntryId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-1/3 rounded bg-gray-200" />
          <div className="h-32 rounded bg-gray-200" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void fetchData()} />;
  }

  return (
    <div className="space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">🔌 Integration Bus</h1>
        <p className="mt-1 text-gray-600">Monitoraggio integrazioni esterne, stato di salute e coda errori.</p>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold">Stato integrazioni</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {data?.integrations.map((integration) => (
            <div key={integration.provider} className="rounded-lg border bg-white p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-medium text-gray-700">
                  {providerLabels[integration.provider] ?? integration.provider}
                </h3>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColors[integration.status]}`}>
                  {statusLabels[integration.status]}
                </span>
              </div>
              <div className="space-y-1 text-xs text-gray-500">
                <p>Latenza: {integration.latencyMs}ms</p>
                <p>Errori consecutivi: {integration.consecutiveFailures}</p>
                <p>Ultimo check: {new Date(integration.lastCheckAt).toLocaleTimeString("it-IT")}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold">
          Coda Errori (Dead Letter Queue)
          {data && data.deadLetterQueue.pending > 0 ? (
            <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-sm text-red-700">
              {data.deadLetterQueue.pending} in attesa
            </span>
          ) : null}
        </h2>

        {data?.deadLetterQueue.entries.length === 0 ? (
          <EmptyState
            icon="✅"
            title="Nessun errore in coda"
            description="Tutte le integrazioni funzionano correttamente oppure le eccezioni sono già state risolte."
          />
        ) : (
          <div className="overflow-hidden rounded-lg border bg-white shadow-sm">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Provider</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Operazione</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Errore</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Tentativi</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Stato</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Azioni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data?.deadLetterQueue.entries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-3 text-sm">{providerLabels[entry.provider] ?? entry.provider}</td>
                    <td className="px-4 py-3 font-mono text-xs">{entry.operation}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-sm text-red-600">{entry.error}</td>
                    <td className="px-4 py-3 text-sm">{entry.attempts}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs ${
                        entry.status === "resolved"
                          ? "bg-green-100 text-green-700"
                          : entry.status === "exhausted"
                            ? "bg-red-100 text-red-700"
                            : "bg-yellow-100 text-yellow-700"
                      }`}>
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {entry.status === "pending" ? (
                        <button
                          onClick={() => void resolveEntry(entry.id)}
                          disabled={busyEntryId === entry.id}
                          className="text-xs text-blue-600 hover:text-blue-800 disabled:opacity-60"
                        >
                          {busyEntryId === entry.id ? "Aggiorno…" : "Risolvi"}
                        </button>
                      ) : null}
                    </td>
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
