"use client";

import { useState, useEffect, useCallback } from "react";
import { CardSkeleton, DataTable, StatusBadge, TableSkeleton, type Column } from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import type { JobDefinition, JobEngineStats, ScheduleConfig } from "@/lib/job-engine";

interface JobData {
  stats: JobEngineStats;
  queue: JobDefinition[];
  history: JobDefinition[];
  schedules: ScheduleConfig[];
}

type ScheduleRow = Record<string, unknown> & {
  id: string;
  type: string;
  description: string;
  cronExpression: string;
  enabled: boolean;
  statusLabel: string;
};

type JobRow = Record<string, unknown> & {
  id: string;
  type: string;
  priority: string;
  priorityLabel: string;
  status: string;
  statusLabel: string;
  createdAtLabel: string;
  completedAtLabel: string;
  payloadSummary: string;
  errorSummary: string;
};

const statusVariants: Record<string, "warning" | "info" | "success" | "error" | "neutral"> = {
  pending: "warning",
  running: "info",
  completed: "success",
  failed: "error",
  retrying: "warning",
  canceled: "neutral",
};

const priorityVariants: Record<string, "neutral" | "info" | "warning" | "error"> = {
  low: "neutral",
  normal: "info",
  high: "warning",
  critical: "error",
};

const priorityLabels: Record<string, string> = {
  low: "Bassa",
  normal: "Normale",
  high: "Alta",
  critical: "Critica",
};

const scheduleColumns: Column<ScheduleRow>[] = [
  { key: "type", header: "Tipo", sortable: true },
  { key: "description", header: "Descrizione", sortable: true },
  { key: "cronExpression", header: "Cron", sortable: true },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={row.enabled ? "success" : "neutral"} dot={row.enabled} />,
  },
];

const queueColumns: Column<JobRow>[] = [
  { key: "type", header: "Job", sortable: true },
  {
    key: "priorityLabel",
    header: "Priorità",
    sortable: true,
    render: (row) => <StatusBadge label={row.priorityLabel} variant={priorityVariants[row.priority]} />,
  },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={statusVariants[row.status]} dot />,
  },
  { key: "createdAtLabel", header: "Creato", sortable: true },
  { key: "payloadSummary", header: "Dettagli", sortable: true },
];

const historyColumns: Column<JobRow>[] = [
  { key: "type", header: "Job", sortable: true },
  {
    key: "priorityLabel",
    header: "Priorità",
    sortable: true,
    render: (row) => <StatusBadge label={row.priorityLabel} variant={priorityVariants[row.priority]} />,
  },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={statusVariants[row.status]} dot />,
  },
  { key: "completedAtLabel", header: "Completato", sortable: true },
  { key: "errorSummary", header: "Esito", sortable: true },
];

function formatDateTime(value?: Date | string) {
  if (!value) return "—";
  return new Date(value).toLocaleString("it-IT");
}

function formatStatusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1).replaceAll("_", " ");
}

export default function JobsPage() {
  const [data, setData] = useState<JobData | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmStop, setConfirmStop] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const { pushToast } = useToast();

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

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void fetchData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchData]);

  const handleAction = async (action: string, extra: Record<string, unknown> = {}) => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      if (res.ok) {
        const labels: Record<string, string> = {
          start: "Job engine avviato",
          stop: "Job engine fermato",
          process_next: "Job processato",
        };
        pushToast({ title: labels[action] ?? "Operazione completata", variant: "success" });
      } else {
        pushToast({ title: "Operazione fallita", variant: "error" });
      }
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
    } finally {
      setActionLoading(false);
      setConfirmStop(false);
      fetchData();
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
        <TableSkeleton rows={5} cols={4} />
      </div>
    );
  }

  const stats = data?.stats;
  const scheduleRows: ScheduleRow[] = (data?.schedules ?? []).map((schedule, index) => ({
    id: `${schedule.type}-${schedule.cronExpression}-${index}`,
    type: schedule.type,
    description: schedule.description,
    cronExpression: schedule.cronExpression,
    enabled: schedule.enabled,
    statusLabel: schedule.enabled ? "Attiva" : "Disattiva",
  }));
  const queueRows: JobRow[] = (data?.queue ?? []).map((job) => ({
    id: job.id,
    type: job.type,
    priority: job.priority,
    priorityLabel: priorityLabels[job.priority] ?? job.priority,
    status: job.status,
    statusLabel: formatStatusLabel(job.status),
    createdAtLabel: formatDateTime(job.createdAt),
    completedAtLabel: formatDateTime(job.completedAt),
    payloadSummary: Object.keys(job.payload ?? {}).join(", ") || "—",
    errorSummary: job.error ?? "In attesa di esecuzione",
  }));
  const historyRows: JobRow[] = (data?.history ?? []).slice().reverse().map((job) => ({
    id: job.id,
    type: job.type,
    priority: job.priority,
    priorityLabel: priorityLabels[job.priority] ?? job.priority,
    status: job.status,
    statusLabel: formatStatusLabel(job.status),
    createdAtLabel: formatDateTime(job.createdAt),
    completedAtLabel: formatDateTime(job.completedAt),
    payloadSummary: Object.keys(job.payload ?? {}).join(", ") || "—",
    errorSummary: job.error ?? "Completato senza errori",
  }));

  return (
    <div className="p-6 space-y-8">
      <Breadcrumbs items={[{ label: "Automazioni", href: "/dashboard/jobs" }, { label: "Job Engine" }]} />

      <ConfirmDialog
        open={confirmStop}
        onClose={() => setConfirmStop(false)}
        onConfirm={() => handleAction("stop")}
        title="Ferma il Job Engine"
        description="I job in coda non verranno eseguiti fino al riavvio. I job in esecuzione completeranno il ciclo corrente."
        confirmLabel="Ferma engine"
        variant="warning"
        loading={actionLoading}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">⚙️ Job Engine</h1>
          <p className="text-gray-600 mt-1">Motore di esecuzione asincrona e schedulazioni</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              if (stats?.isRunning) {
                setConfirmStop(true);
              } else {
                handleAction("start");
              }
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              stats?.isRunning
                ? "bg-red-100 text-red-700 hover:bg-red-200"
                : "bg-green-100 text-green-700 hover:bg-green-200"
            }`}
          >
            {stats?.isRunning ? "⏹ Ferma" : "▶ Avvia"}
          </button>
          <button
            onClick={() => handleAction("process_next")}
            className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200"
          >
            ⏭ Processa Prossimo
          </button>
        </div>
      </div>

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

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Schedulazioni Attive</h2>
        <DataTable<ScheduleRow>
          columns={scheduleColumns}
          data={scheduleRows}
          rowKey={(row) => row.id}
          searchable
          searchPlaceholder="Cerca schedulazioni..."
          emptyMessage="Nessuna schedulazione disponibile."
        />
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Coda Lavori</h2>
        <DataTable<JobRow>
          columns={queueColumns}
          data={queueRows}
          rowKey={(row) => row.id}
          searchable
          searchPlaceholder="Cerca job in coda..."
          emptyMessage="Nessun job in coda."
        />
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Cronologia Recente</h2>
        <DataTable<JobRow>
          columns={historyColumns}
          data={historyRows}
          rowKey={(row) => row.id}
          searchable
          searchPlaceholder="Cerca job eseguiti..."
          emptyMessage="Nessun job eseguito."
        />
      </section>
    </div>
  );
}
