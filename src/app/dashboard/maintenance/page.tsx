"use client";

import { DataTable, StatusBadge, type Column } from "@/components/ui";
import {
  getCategoryLabel,
  getUrgencyLabel,
  getStatusLabel,
  DEFAULT_PREVENTIVE_TASKS,
  CATEGORY_ICONS,
} from "@/lib/maintenance-tracker";
import type { MaintenanceCategory, MaintenanceUrgency, MaintenanceStatus } from "@/lib/maintenance-tracker";
import { getPropertyName, properties } from "@/lib/data";
import { SampleDataBanner } from "@/components/sample-data-banner";

const sampleTickets = [
  {
    id: "mt-1",
    propertyId: properties[0]?.id ?? "p1",
    category: "plumbing" as MaintenanceCategory,
    urgency: "high" as MaintenanceUrgency,
    title: "Perdita rubinetto bagno",
    description: "Il rubinetto del lavandino gocciola costantemente. Segnalato dalla cleaner durante pulizia.",
    status: "assigned" as MaintenanceStatus,
    reportedBy: "Maria (Cleaner)",
    estimatedCost: 120,
    createdAt: "2026-01-18",
  },
  {
    id: "mt-2",
    propertyId: properties[1]?.id ?? "p2",
    category: "appliance" as MaintenanceCategory,
    urgency: "normal" as MaintenanceUrgency,
    title: "Lavastoviglie non scarica",
    description: "Ciclo di lavaggio si completa ma l'acqua non viene scaricata.",
    status: "open" as MaintenanceStatus,
    reportedBy: "Sistema",
    estimatedCost: 200,
    createdAt: "2026-01-19",
  },
  {
    id: "mt-3",
    propertyId: properties[0]?.id ?? "p1",
    category: "hvac" as MaintenanceCategory,
    urgency: "low" as MaintenanceUrgency,
    title: "Pulizia filtri condizionatore",
    description: "Manutenzione programmata trimestrale.",
    status: "resolved" as MaintenanceStatus,
    reportedBy: "Programmata",
    estimatedCost: 80,
    actualCost: 75,
    createdAt: "2026-01-10",
  },
];

const sampleVendors = [
  { name: "Idraulica Romagna", specialty: "Idraulico", phone: "0543 123456", rating: 4.8, totalJobs: 12 },
  { name: "Elettro Service FC", specialty: "Elettricista", phone: "0543 234567", rating: 4.6, totalJobs: 8 },
  { name: "Clima Tech Forlì", specialty: "Tecnico climatizzazione", phone: "0543 345678", rating: 4.9, totalJobs: 5 },
];

type TicketRow = Record<string, unknown> & {
  id: string;
  title: string;
  propertyName: string;
  reportedBy: string;
  category: MaintenanceCategory;
  categoryLabel: string;
  urgency: MaintenanceUrgency;
  urgencyLabel: string;
  status: MaintenanceStatus;
  statusLabel: string;
  estimatedCost: number;
  estimatedCostLabel: string;
  createdAt: string;
  description: string;
};

const urgencyVariants: Record<MaintenanceUrgency, "neutral" | "info" | "warning" | "error"> = {
  low: "neutral",
  normal: "info",
  high: "warning",
  emergency: "error",
};

const statusVariants: Record<MaintenanceStatus, "error" | "warning" | "info" | "success" | "neutral"> = {
  open: "error",
  assigned: "warning",
  in_progress: "info",
  resolved: "success",
  closed: "neutral",
};

const ticketColumns: Column<TicketRow>[] = [
  {
    key: "title",
    header: "Ticket",
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-semibold text-slate-900">{row.title}</p>
        <p className="mt-1 text-xs text-slate-500">{row.propertyName} · Segnalato da {row.reportedBy}</p>
        <p className="mt-2 text-xs text-slate-500">{row.description}</p>
      </div>
    ),
  },
  {
    key: "categoryLabel",
    header: "Categoria",
    sortable: true,
    render: (row) => (
      <div className="flex items-center gap-2">
        <span className="text-base">{CATEGORY_ICONS[row.category]}</span>
        <span>{row.categoryLabel}</span>
      </div>
    ),
  },
  {
    key: "urgencyLabel",
    header: "Urgenza",
    sortable: true,
    render: (row) => <StatusBadge label={row.urgencyLabel} variant={urgencyVariants[row.urgency]} dot />,
  },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={statusVariants[row.status]} />,
  },
  {
    key: "estimatedCost",
    header: "Costo stimato",
    sortable: true,
    render: (row) => row.estimatedCostLabel,
  },
  {
    key: "createdAt",
    header: "Creato",
    sortable: true,
  },
];

export default function MaintenancePage() {
  const openTickets = sampleTickets.filter((t) => t.status !== "resolved" && t.status !== "closed").length;
  const totalCost = sampleTickets.reduce((sum, t) => sum + (t.estimatedCost ?? 0), 0);
  const ticketRows: TicketRow[] = sampleTickets.map((ticket) => ({
    id: ticket.id,
    title: ticket.title,
    propertyName: getPropertyName(ticket.propertyId),
    reportedBy: ticket.reportedBy,
    category: ticket.category,
    categoryLabel: getCategoryLabel(ticket.category),
    urgency: ticket.urgency,
    urgencyLabel: getUrgencyLabel(ticket.urgency),
    status: ticket.status,
    statusLabel: getStatusLabel(ticket.status),
    estimatedCost: ticket.estimatedCost,
    estimatedCostLabel: `€${ticket.estimatedCost}`,
    createdAt: ticket.createdAt,
    description: ticket.description,
  }));

  return (
    <div className="space-y-8">
      <SampleDataBanner />
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Manutenzione Smart</h1>
        <p className="mt-2 text-sm text-slate-500">
          Ticket manutenzione, gestione fornitori, costi e manutenzione preventiva — integrato con le pulizie.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Ticket aperti</p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{openTickets}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Costo stimato totale</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">€{totalCost}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Manutenzioni preventive</p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">{DEFAULT_PREVENTIVE_TASKS.length}</p>
          <p className="mt-1 text-sm text-slate-500">attività programmate</p>
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Ticket attivi</h2>
        <div className="mt-4">
          <DataTable<TicketRow>
            columns={ticketColumns}
            data={ticketRows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca ticket, proprietà o categoria..."
          />
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Fornitori</h2>
          <div className="mt-4 space-y-3">
            {sampleVendors.map((vendor) => (
              <div key={vendor.name} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{vendor.name}</p>
                  <p className="text-xs text-slate-500">{vendor.specialty} · {vendor.phone}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-amber-600">★ {vendor.rating}</p>
                  <p className="text-xs text-slate-400">{vendor.totalJobs} lavori</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Manutenzione preventiva</h2>
          <div className="mt-4 space-y-2">
            {DEFAULT_PREVENTIVE_TASKS.map((task) => (
              <div key={task.taskName} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-sm">
                <div className="flex items-center gap-2">
                  <span>{CATEGORY_ICONS[task.category]}</span>
                  <span className="text-slate-900">{task.taskName}</span>
                </div>
                <span className="text-xs text-slate-500">Ogni {task.intervalDays} giorni</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
