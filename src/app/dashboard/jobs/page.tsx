"use client";

import { useState, useEffect, useCallback } from "react";
import type { JobDefinition, JobEngineStats, ScheduleConfig } from "@/lib/job-engine";

interface JobData {
  stats: JobEngineStats;
  queue: JobDefinition[];
  history: JobDefinition[];
  schedules: ScheduleConfig[];
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  running: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  retrying: "bg-orange-100 text-orange-800",
  canceled: "bg-gray-100 text-gray-600",
};

const priorityColors: Record<string, string> = {
  low: "text-gray-500",
  normal: "text-blue-600",
  high: "text-orange-600",
  critical: "text-red-600 font-bold",
};

export default function JobsPage() {
  const [data, setData] = useState<JobData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/jobs");
      const json = await res.json();
      setData(json);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = async (action: string, extra: Record<string, unknown> = {}) => {
    await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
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

  const stats = data?.stats;

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">⚙️ Job Engine</h1>
          <p className="text-gray-600 mt-1">Motore di esecuzione asincrona e schedulazioni</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => handleAction(stats?.isRunning ? 'stop' : 'start')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              stats?.isRunning
                ? 'bg-red-100 text-red-700 hover:bg-red-200'
                : 'bg-green-100 text-green-700 hover:bg-green-200'
            }`}
          >
            {stats?.isRunning ? '⏹ Ferma' : '▶ Avvia'}
          </button>
          <button
            onClick={() => handleAction('process_next')}
            className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200"
          >
            ⏭ Processa Prossimo
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-gray-500">Coda</p>
          <p className="text-2xl font-bold">{stats?.queueLength ?? 0}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-gray-500">Completati</p>
          <p className="text-2xl font-bold text-green-600">{stats?.completedJobs ?? 0}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-gray-500">Falliti</p>
          <p className="text-2xl font-bold text-red-600">{stats?.failedJobs ?? 0}</p>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <p className="text-sm text-gray-500">Schedulazioni</p>
          <p className="text-2xl font-bold text-blue-600">{stats?.activeSchedules ?? 0}</p>
        </div>
      </div>

      {/* Active Schedules */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Schedulazioni Attive</h2>
        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Tipo</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Descrizione</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Cron</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Stato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {data?.schedules.map((schedule, i) => (
                <tr key={i}>
                  <td className="px-4 py-3 text-sm font-mono">{schedule.type}</td>
                  <td className="px-4 py-3 text-sm">{schedule.description}</td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-500">{schedule.cronExpression}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      schedule.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {schedule.enabled ? 'Attiva' : 'Disattiva'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Queue */}
      {data?.queue && data.queue.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Coda Lavori</h2>
          <div className="space-y-2">
            {data.queue.map((job) => (
              <div key={job.id} className="bg-white rounded-lg border p-3 flex items-center justify-between">
                <div>
                  <span className="font-mono text-sm">{job.type}</span>
                  <span className={`ml-2 text-xs ${priorityColors[job.priority]}`}>{job.priority}</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs ${statusColors[job.status]}`}>
                  {job.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Cronologia Recente</h2>
        {data?.history && data.history.length > 0 ? (
          <div className="space-y-2">
            {data.history.slice().reverse().map((job) => (
              <div key={job.id} className="bg-white rounded-lg border p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm">{job.type}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs ${statusColors[job.status]}`}>
                    {job.status}
                  </span>
                </div>
                <div className="text-xs text-gray-500">
                  {job.completedAt ? new Date(job.completedAt).toLocaleTimeString("it-IT") : '—'}
                  {job.error && <span className="ml-2 text-red-500">{job.error}</span>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">Nessun job eseguito</p>
        )}
      </div>
    </div>
  );
}
