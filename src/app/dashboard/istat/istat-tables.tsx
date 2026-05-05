"use client";

import { DataTable, StatusBadge, type Column } from "@/components/ui";

export type ReportRow = Record<string, unknown> & {
  id: string;
  propertyName: string;
  period: string;
  accommodationTypeLabel: string;
  totalArrivals: number;
  totalDepartures: number;
  totalNights: number;
  foreignGuests: number;
  status: string;
  statusLabel: string;
  nationalitySummary: string;
}

export type DeadlineRow = Record<string, unknown> & {
  id: string;
  propertyName: string;
  complianceTypeLabel: string;
  description: string;
  dueDate: string;
  status: string;
  statusLabel: string;
}

const reportStatusVariants: Record<string, "success" | "info" | "neutral"> = {
  submitted: "success",
  generated: "info",
  draft: "neutral",
};

const deadlineStatusVariants: Record<string, "warning" | "success" | "error" | "neutral"> = {
  pending: "warning",
  completed: "success",
  overdue: "error",
  dismissed: "neutral",
};

const reportColumns: Column<ReportRow>[] = [
  { key: "propertyName", header: "Proprietà", sortable: true },
  { key: "period", header: "Periodo", sortable: true },
  { key: "accommodationTypeLabel", header: "Tipologia", sortable: true },
  { key: "totalArrivals", header: "Arrivi", sortable: true },
  { key: "totalDepartures", header: "Partenze", sortable: true },
  { key: "totalNights", header: "Presenze", sortable: true },
  { key: "foreignGuests", header: "Stranieri", sortable: true },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={reportStatusVariants[row.status] ?? "neutral"} dot />,
  },
  {
    key: "nationalitySummary",
    header: "Nazionalità",
    render: (row) => <p className="text-xs text-slate-500">{row.nationalitySummary}</p>,
  },
];

const deadlineColumns: Column<DeadlineRow>[] = [
  { key: "propertyName", header: "Proprietà", sortable: true },
  { key: "complianceTypeLabel", header: "Adempimento", sortable: true },
  { key: "description", header: "Descrizione", sortable: true },
  { key: "dueDate", header: "Scadenza", sortable: true },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={deadlineStatusVariants[row.status] ?? "neutral"} />,
  },
];

interface IstatTablesProps {
  reportRows: ReportRow[];
  deadlineRows: DeadlineRow[];
}

export function IstatTables({ reportRows, deadlineRows }: IstatTablesProps) {
  return (
    <>
      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Report ISTAT mensili</h2>
        <div className="mt-4">
          <DataTable<ReportRow>
            columns={reportColumns}
            data={reportRows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca report, periodo o nazionalità..."
          />
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Calendario Compliance</h2>
        <p className="mt-1 text-sm text-slate-500">Tutte le scadenze: Alloggiati, Tassa, ISTAT, CIN</p>
        <div className="mt-4">
          <DataTable<DeadlineRow>
            columns={deadlineColumns}
            data={deadlineRows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca scadenze compliance..."
          />
        </div>
      </section>
    </>
  );
}
