import { getSystemHealth, getBusinessMetrics, getRecentErrors } from "@/lib/observability";
import { StatusBadge } from "@/components/ui/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminHealthPage() {
  const health = await getSystemHealth();
  const metrics = getBusinessMetrics();
  const recentErrors = getRecentErrors().slice(-10);

  const statusVariant = health.status === "healthy" ? "success" as const : health.status === "degraded" ? "warning" as const : "error" as const;

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-slate-800 to-slate-900 p-8 text-white shadow-lg">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-300">
          Admin — Salute del Sistema
        </p>
        <h1 className="mt-3 text-3xl font-bold">Monitoraggio & Osservabilità</h1>
        <p className="mt-2 text-sm text-slate-300">
          Uptime: {Math.floor(health.uptime / 3600)}h {Math.floor((health.uptime % 3600) / 60)}m | Versione: {health.version}
        </p>
      </section>

      {/* Overall Status */}
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-slate-700">Stato sistema:</span>
        <StatusBadge label={health.status.toUpperCase()} variant={statusVariant} dot />
      </div>

      {/* Health Checks */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Controlli di Salute</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {Object.entries(health.checks).map(([name, check]) => (
            <div key={name} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-4">
              <div>
                <p className="text-sm font-medium text-slate-700 capitalize">{name}</p>
                {check.message && <p className="text-xs text-slate-400">{check.message}</p>}
              </div>
              <div className="flex items-center gap-2">
                {check.latency != null && <span className="text-xs text-slate-400">{check.latency}ms</span>}
                <StatusBadge
                  label={check.status}
                  variant={check.status === "healthy" ? "success" : check.status === "degraded" ? "warning" : "error"}
                  dot
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Business Metrics */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Metriche di Business</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">API Gateway</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{metrics.apiGateway.totalRequests}</p>
            <p className="text-xs text-slate-400">Richieste totali — Latenza media: {metrics.apiGateway.avgLatencyMs}ms</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Job Engine</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{metrics.jobEngine.queueDepth}</p>
            <p className="text-xs text-slate-400">Profondità coda — Fallimenti: {(metrics.jobEngine.failureRate * 100).toFixed(1)}%</p>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Integration Bus</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{metrics.integrationBus.dlqSize}</p>
            <p className="text-xs text-slate-400">DLQ size — Adattatori: {Object.keys(metrics.integrationBus.adapters).length}</p>
          </div>
        </div>
      </section>

      {/* Recent Errors */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Errori Recenti</h2>
        {recentErrors.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            ✅ Nessun errore recente
          </div>
        ) : (
          <div className="space-y-2">
            {recentErrors.map((err, i) => (
              <div key={i} className="rounded-lg border border-rose-100 bg-rose-50/50 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-rose-700">{err.message}</p>
                  <span className="text-xs text-slate-400">{new Date(err.timestamp).toLocaleString("it-IT")}</span>
                </div>
                {err.stack && (
                  <pre className="mt-1 text-xs text-slate-500 overflow-x-auto">{err.stack.split("\n").slice(0, 3).join("\n")}</pre>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
