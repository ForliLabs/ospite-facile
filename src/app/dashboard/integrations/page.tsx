"use client";

import { useState, useEffect, useCallback } from "react";
import type { IntegrationHealthStatus, DeadLetterEntry } from "@/lib/integration-bus";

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

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/integrations");
      const json = await res.json();
      setData(json);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const resolveEntry = async (id: string) => {
    await fetch("/api/integrations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deadLetterId: id, action: "resolve" }),
    });
    fetchData();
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

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">🔌 Integration Bus</h1>
        <p className="text-gray-600 mt-1">Monitoraggio integrazioni esterne, stato di salute e coda errori</p>
      </div>

      {/* Health Status Grid */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Stato Integrazioni</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {data?.integrations.map((integration) => (
            <div key={integration.provider} className="bg-white rounded-lg border p-4 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-sm text-gray-700">
                  {providerLabels[integration.provider] ?? integration.provider}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[integration.status]}`}>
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

      {/* Dead Letter Queue */}
      <div>
        <h2 className="text-lg font-semibold mb-4">
          Coda Errori (Dead Letter Queue)
          {data && data.deadLetterQueue.pending > 0 && (
            <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-sm">
              {data.deadLetterQueue.pending} in attesa
            </span>
          )}
        </h2>

        {data?.deadLetterQueue.entries.length === 0 ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
            <p className="text-green-700 font-medium">✅ Nessun errore in coda</p>
            <p className="text-green-600 text-sm mt-1">Tutte le integrazioni funzionano correttamente</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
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
                    <td className="px-4 py-3 text-sm font-mono text-xs">{entry.operation}</td>
                    <td className="px-4 py-3 text-sm text-red-600 max-w-xs truncate">{entry.error}</td>
                    <td className="px-4 py-3 text-sm">{entry.attempts}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${
                        entry.status === 'resolved' ? 'bg-green-100 text-green-700' :
                        entry.status === 'exhausted' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {entry.status === 'pending' && (
                        <button
                          onClick={() => resolveEntry(entry.id)}
                          className="text-xs text-blue-600 hover:text-blue-800"
                        >
                          Risolvi
                        </button>
                      )}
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
