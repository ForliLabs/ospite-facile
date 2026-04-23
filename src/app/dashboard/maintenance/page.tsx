import {
  getCategoryLabel,
  getUrgencyLabel,
  getUrgencyColor,
  getStatusLabel,
  getStatusColor,
  DEFAULT_PREVENTIVE_TASKS,
  CATEGORY_ICONS,
} from "@/lib/maintenance-tracker";
import type { MaintenanceCategory, MaintenanceUrgency, MaintenanceStatus } from "@/lib/maintenance-tracker";
import { getPropertyName, properties } from "@/lib/data";

// Sample tickets for demo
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

export default function MaintenancePage() {
  const openTickets = sampleTickets.filter((t) => t.status !== "resolved" && t.status !== "closed").length;
  const totalCost = sampleTickets.reduce((sum, t) => sum + (t.estimatedCost ?? 0), 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Manutenzione Smart</h1>
        <p className="mt-2 text-sm text-slate-500">
          Ticket manutenzione, gestione fornitori, costi e manutenzione preventiva — integrato con le pulizie.
        </p>
      </div>

      {/* Stats */}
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

      {/* Active Tickets */}
      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Ticket attivi</h2>
        <div className="mt-4 space-y-3">
          {sampleTickets.map((ticket) => (
            <article key={ticket.id} className="rounded-2xl border border-slate-100 p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{CATEGORY_ICONS[ticket.category]}</span>
                  <div>
                    <h3 className="font-semibold text-slate-900">{ticket.title}</h3>
                    <p className="text-xs text-slate-500">
                      {getPropertyName(ticket.propertyId)} · Segnalato da {ticket.reportedBy}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getUrgencyColor(ticket.urgency)}`}>
                    {getUrgencyLabel(ticket.urgency)}
                  </span>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(ticket.status)}`}>
                    {getStatusLabel(ticket.status)}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-600">{ticket.description}</p>
              <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                <span>Categoria: {getCategoryLabel(ticket.category)}</span>
                <span>Costo stimato: €{ticket.estimatedCost}</span>
                <span>Creato: {ticket.createdAt}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Vendors & Preventive */}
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
