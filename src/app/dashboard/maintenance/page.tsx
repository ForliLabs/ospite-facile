"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { DataTable, FormField, StatusBadge, type Column } from "@/components/ui";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui-states";
import { useToast } from "@/components/ui/toast";
import {
  getCategoryLabel,
  getStatusLabel,
  getUrgencyLabel,
  suggestVendorSpecialty,
  type MaintenanceCategory,
  type MaintenanceStatus,
  type MaintenanceUrgency,
} from "@/lib/maintenance-tracker";
import { CalendarDays, Users, Wrench } from "lucide-react";

interface PropertyOption {
  id: string;
  name: string;
  city: string;
}

interface MaintenanceTicketApi {
  id: string;
  propertyId: string;
  category: MaintenanceCategory;
  urgency: MaintenanceUrgency;
  title: string;
  description: string;
  status: MaintenanceStatus;
  vendorId: string | null;
  estimatedCost: number | null;
  actualCost: number | null;
  scheduledFor: string | null;
  notes: string;
  createdAt: string;
}

interface MaintenanceVendorApi {
  id: string;
  name: string;
  specialty: string;
  phone: string;
  email: string;
  rating: number;
  totalJobs: number;
  notes: string;
}

interface PreventiveMaintenanceApi {
  id: string;
  propertyId: string;
  taskName: string;
  category: MaintenanceCategory;
  intervalDays: number;
  nextDueAt: string | null;
  notes: string;
}

interface MaintenanceResponse {
  properties: PropertyOption[];
  tickets: MaintenanceTicketApi[];
  vendors: MaintenanceVendorApi[];
  preventive: PreventiveMaintenanceApi[];
}

type TicketRow = Record<string, unknown> & {
  id: string;
  title: string;
  propertyName: string;
  categoryLabel: string;
  urgencyLabel: string;
  urgency: MaintenanceUrgency;
  statusLabel: string;
  status: MaintenanceStatus;
  estimatedCost: number;
  estimatedCostLabel: string;
  createdAt: string;
};

type TicketEditState = {
  status: MaintenanceStatus;
  vendorId: string;
  estimatedCost: string;
  actualCost: string;
  scheduledFor: string;
  notes: string;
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
  { key: "title", header: "Ticket", sortable: true },
  { key: "propertyName", header: "Proprietà", sortable: true },
  { key: "categoryLabel", header: "Categoria", sortable: true },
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
  { key: "createdAt", header: "Creato", sortable: true },
];

function formatEuro(value: number) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value);
}

export default function MaintenancePage() {
  const [data, setData] = useState<MaintenanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<"ticket" | "vendor" | "preventive" | null>(null);
  const [savingTicketId, setSavingTicketId] = useState<string | null>(null);
  const [ticketForm, setTicketForm] = useState({
    propertyId: "",
    category: "general" as MaintenanceCategory,
    urgency: "normal" as MaintenanceUrgency,
    title: "",
    description: "",
    estimatedCost: "",
  });
  const [vendorForm, setVendorForm] = useState({ name: "", specialty: "", phone: "", email: "", notes: "" });
  const [preventiveForm, setPreventiveForm] = useState({
    propertyId: "",
    taskName: "",
    category: "general" as MaintenanceCategory,
    intervalDays: "90",
    nextDueAt: "",
    notes: "",
  });
  const [ticketEdits, setTicketEdits] = useState<Record<string, TicketEditState>>({});
  const { pushToast } = useToast();

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/maintenance", { cache: "no-store" });
      const payload = (await response.json()) as MaintenanceResponse | { error?: string };
      if (!response.ok || !("tickets" in payload)) {
        throw new Error("error" in payload ? payload.error : "Impossibile caricare la manutenzione.");
      }

      setData(payload);
      setTicketForm((prev) => ({ ...prev, propertyId: prev.propertyId || payload.properties[0]?.id || "" }));
      setPreventiveForm((prev) => ({ ...prev, propertyId: prev.propertyId || payload.properties[0]?.id || "" }));
      setTicketEdits(
        Object.fromEntries(
          payload.tickets.map((ticket) => [
            ticket.id,
            {
              status: ticket.status,
              vendorId: ticket.vendorId ?? "",
              estimatedCost: ticket.estimatedCost?.toString() ?? "",
              actualCost: ticket.actualCost?.toString() ?? "",
              scheduledFor: ticket.scheduledFor ? ticket.scheduledFor.slice(0, 10) : "",
              notes: ticket.notes ?? "",
            },
          ])
        )
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Errore inatteso.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const propertyMap = useMemo(
    () => new Map((data?.properties ?? []).map((property) => [property.id, property.name])),
    [data?.properties]
  );
  const openTickets = useMemo(
    () => (data?.tickets ?? []).filter((ticket) => ["open", "assigned", "in_progress"].includes(ticket.status)),
    [data?.tickets]
  );
  const overduePreventive = useMemo(
    () => (data?.preventive ?? []).filter((task) => task.nextDueAt && new Date(task.nextDueAt) < new Date()),
    [data?.preventive]
  );
  const ticketRows = useMemo<TicketRow[]>(
    () =>
      (data?.tickets ?? []).map((ticket) => ({
        id: ticket.id,
        title: ticket.title,
        propertyName: propertyMap.get(ticket.propertyId) ?? ticket.propertyId,
        categoryLabel: getCategoryLabel(ticket.category),
        urgencyLabel: getUrgencyLabel(ticket.urgency),
        urgency: ticket.urgency,
        statusLabel: getStatusLabel(ticket.status),
        status: ticket.status,
        estimatedCost: ticket.estimatedCost ?? 0,
        estimatedCostLabel: ticket.estimatedCost ? formatEuro(ticket.estimatedCost) : "—",
        createdAt: new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short" }).format(new Date(ticket.createdAt)),
      })),
    [data?.tickets, propertyMap]
  );

  async function createTicket() {
    if (!ticketForm.propertyId || !ticketForm.title.trim()) {
      pushToast({ title: "Ticket incompleto", description: "Seleziona una proprietà e inserisci un titolo.", variant: "error" });
      return;
    }

    setSubmitting("ticket");
    try {
      const response = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_ticket",
          ...ticketForm,
          estimatedCost: Number(ticketForm.estimatedCost) || undefined,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile creare il ticket.");
      }

      pushToast({ title: "Ticket creato", variant: "success" });
      setTicketForm((prev) => ({ ...prev, title: "", description: "", estimatedCost: "" }));
      await loadData();
    } catch (submitError) {
      pushToast({
        title: "Creazione non riuscita",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function createVendor() {
    if (!vendorForm.name.trim()) {
      pushToast({ title: "Fornitore incompleto", description: "Inserisci almeno il nome del fornitore.", variant: "error" });
      return;
    }

    setSubmitting("vendor");
    try {
      const response = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_vendor", ...vendorForm }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile creare il fornitore.");
      }

      pushToast({ title: "Fornitore salvato", variant: "success" });
      setVendorForm({ name: "", specialty: "", phone: "", email: "", notes: "" });
      await loadData();
    } catch (submitError) {
      pushToast({
        title: "Salvataggio non riuscito",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function createPreventiveSchedule() {
    if (!preventiveForm.propertyId || !preventiveForm.taskName.trim()) {
      pushToast({ title: "Piano incompleto", description: "Seleziona una proprietà e il task preventivo.", variant: "error" });
      return;
    }

    setSubmitting("preventive");
    try {
      const response = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_preventive",
          ...preventiveForm,
          intervalDays: Number(preventiveForm.intervalDays) || 90,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile creare il piano.");
      }

      pushToast({ title: "Piano preventivo creato", variant: "success" });
      setPreventiveForm((prev) => ({ ...prev, taskName: "", intervalDays: "90", nextDueAt: "", notes: "" }));
      await loadData();
    } catch (submitError) {
      pushToast({
        title: "Piano non creato",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setSubmitting(null);
    }
  }

  async function saveTicket(ticketId: string) {
    const editState = ticketEdits[ticketId];
    if (!editState) return;

    setSavingTicketId(ticketId);
    try {
      const response = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_ticket",
          ticketId,
          ...editState,
          estimatedCost: editState.estimatedCost ? Number(editState.estimatedCost) : "",
          actualCost: editState.actualCost ? Number(editState.actualCost) : "",
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile aggiornare il ticket.");
      }

      pushToast({ title: "Ticket aggiornato", variant: "success" });
      await loadData();
    } catch (saveError) {
      pushToast({
        title: "Aggiornamento non riuscito",
        description: saveError instanceof Error ? saveError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setSavingTicketId(null);
    }
  }

  if (loading) {
    return <LoadingState message="Carico ticket, fornitori e manutenzioni preventive…" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadData()} />;
  }

  if (!data?.properties.length) {
    return (
      <EmptyState
        icon="🏠"
        title="Aggiungi prima una proprietà"
        description="La manutenzione diventa operativa appena hai almeno una proprietà nel portfolio."
        actionHref="/dashboard/properties/new"
        actionLabel="Crea proprietà"
      />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Manutenzione Smart</h1>
        <p className="mt-2 text-sm text-slate-500">
          Ticket reali, assegnazione fornitori e manutenzione preventiva con next actions direttamente dal workspace.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard icon={<Wrench className="h-5 w-5 text-amber-600" />} label="Ticket aperti" value={String(openTickets.length)} helper="open, assigned e in_progress" />
        <MetricCard icon={<Users className="h-5 w-5 text-indigo-600" />} label="Fornitori disponibili" value={String(data.vendors.length)} helper="rubrica operativa condivisa" />
        <MetricCard icon={<CalendarDays className="h-5 w-5 text-rose-600" />} label="Preventivi in scadenza" value={String(overduePreventive.length)} helper="task preventivi overdue" />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Apri nuovo ticket</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FormField
              label="Proprietà"
              type="select"
              value={ticketForm.propertyId}
              onChange={(event) => setTicketForm((prev) => ({ ...prev, propertyId: event.target.value }))}
              options={data.properties.map((property) => ({ value: property.id, label: property.name }))}
            />
            <FormField
              label="Categoria"
              type="select"
              value={ticketForm.category}
              onChange={(event) => setTicketForm((prev) => ({ ...prev, category: event.target.value as MaintenanceCategory }))}
              options={[
                { value: "general", label: "Generale" },
                { value: "plumbing", label: "Idraulica" },
                { value: "electrical", label: "Elettricità" },
                { value: "appliance", label: "Elettrodomestici" },
                { value: "hvac", label: "Climatizzazione" },
                { value: "structural", label: "Strutturale" },
              ]}
            />
            <FormField
              label="Urgenza"
              type="select"
              value={ticketForm.urgency}
              onChange={(event) => setTicketForm((prev) => ({ ...prev, urgency: event.target.value as MaintenanceUrgency }))}
              options={[
                { value: "low", label: "Bassa" },
                { value: "normal", label: "Normale" },
                { value: "high", label: "Alta" },
                { value: "emergency", label: "Emergenza" },
              ]}
            />
            <FormField
              label="Costo stimato (€)"
              type="number"
              value={ticketForm.estimatedCost}
              onChange={(event) => setTicketForm((prev) => ({ ...prev, estimatedCost: event.target.value }))}
            />
            <FormField
              label="Titolo"
              value={ticketForm.title}
              onChange={(event) => setTicketForm((prev) => ({ ...prev, title: event.target.value }))}
              className="md:col-span-2"
              required
            />
            <FormField
              label="Descrizione"
              type="textarea"
              rows={4}
              value={ticketForm.description}
              onChange={(event) => setTicketForm((prev) => ({ ...prev, description: event.target.value }))}
              className="md:col-span-2"
            />
          </div>
          <button
            type="button"
            onClick={() => void createTicket()}
            disabled={submitting === "ticket"}
            className="mt-4 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting === "ticket" ? "Creo ticket…" : "Crea ticket"}
          </button>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Aggiungi fornitore</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <FormField label="Nome" value={vendorForm.name} onChange={(event) => setVendorForm((prev) => ({ ...prev, name: event.target.value }))} required />
            <FormField label="Specialty" value={vendorForm.specialty} onChange={(event) => setVendorForm((prev) => ({ ...prev, specialty: event.target.value }))} placeholder={suggestVendorSpecialty(ticketForm.category)} />
            <FormField label="Telefono" type="tel" value={vendorForm.phone} onChange={(event) => setVendorForm((prev) => ({ ...prev, phone: event.target.value }))} />
            <FormField label="Email" type="email" value={vendorForm.email} onChange={(event) => setVendorForm((prev) => ({ ...prev, email: event.target.value }))} />
            <FormField label="Note" type="textarea" rows={4} value={vendorForm.notes} onChange={(event) => setVendorForm((prev) => ({ ...prev, notes: event.target.value }))} className="md:col-span-2" />
          </div>
          <button
            type="button"
            onClick={() => void createVendor()}
            disabled={submitting === "vendor"}
            className="mt-4 rounded-2xl border border-indigo-200 px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting === "vendor" ? "Salvo fornitore…" : "Salva fornitore"}
          </button>
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Board ticket operativi</h2>
            <p className="mt-1 text-sm text-slate-500">Aggiorna stato, vendor, pianificazione e costi senza uscire dalla pagina.</p>
          </div>
          <StatusBadge label={`${openTickets.length} attivi`} variant={openTickets.length ? "warning" : "success"} />
        </div>
        <div className="mt-4 space-y-4">
          {openTickets.length ? openTickets.map((ticket) => {
            const editState = ticketEdits[ticket.id] ?? {
              status: ticket.status,
              vendorId: ticket.vendorId ?? "",
              estimatedCost: ticket.estimatedCost?.toString() ?? "",
              actualCost: ticket.actualCost?.toString() ?? "",
              scheduledFor: ticket.scheduledFor ? ticket.scheduledFor.slice(0, 10) : "",
              notes: ticket.notes ?? "",
            };

            return (
              <article key={ticket.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{propertyMap.get(ticket.propertyId) ?? ticket.propertyId}</p>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900">{ticket.title}</h3>
                    <p className="mt-2 text-sm text-slate-500">{ticket.description || "Nessuna descrizione fornita."}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <StatusBadge label={getCategoryLabel(ticket.category)} variant="neutral" />
                      <StatusBadge label={getUrgencyLabel(ticket.urgency)} variant={urgencyVariants[ticket.urgency]} />
                      <StatusBadge label={getStatusLabel(ticket.status)} variant={statusVariants[ticket.status]} />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:w-[420px]">
                    <FormField
                      label="Stato"
                      type="select"
                      value={editState.status}
                      onChange={(event) => setTicketEdits((prev) => ({ ...prev, [ticket.id]: { ...editState, status: event.target.value as MaintenanceStatus } }))}
                      options={[
                        { value: "open", label: "Aperto" },
                        { value: "assigned", label: "Assegnato" },
                        { value: "in_progress", label: "In corso" },
                        { value: "resolved", label: "Risolto" },
                        { value: "closed", label: "Chiuso" },
                      ]}
                    />
                    <FormField
                      label="Fornitore"
                      type="select"
                      value={editState.vendorId}
                      onChange={(event) => setTicketEdits((prev) => ({ ...prev, [ticket.id]: { ...editState, vendorId: event.target.value } }))}
                      options={[{ value: "", label: "Da assegnare" }, ...data.vendors.map((vendor) => ({ value: vendor.id, label: vendor.name }))]}
                    />
                    <FormField
                      label="Costo stimato (€)"
                      type="number"
                      value={editState.estimatedCost}
                      onChange={(event) => setTicketEdits((prev) => ({ ...prev, [ticket.id]: { ...editState, estimatedCost: event.target.value } }))}
                    />
                    <FormField
                      label="Costo effettivo (€)"
                      type="number"
                      value={editState.actualCost}
                      onChange={(event) => setTicketEdits((prev) => ({ ...prev, [ticket.id]: { ...editState, actualCost: event.target.value } }))}
                    />
                    <FormField
                      label="Schedulato per"
                      type="date"
                      value={editState.scheduledFor}
                      onChange={(event) => setTicketEdits((prev) => ({ ...prev, [ticket.id]: { ...editState, scheduledFor: event.target.value } }))}
                    />
                    <FormField
                      label="Note interne"
                      type="textarea"
                      rows={3}
                      value={editState.notes}
                      onChange={(event) => setTicketEdits((prev) => ({ ...prev, [ticket.id]: { ...editState, notes: event.target.value } }))}
                      className="sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => void saveTicket(ticket.id)}
                      disabled={savingTicketId === ticket.id}
                      className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
                    >
                      {savingTicketId === ticket.id ? "Aggiorno ticket…" : "Salva aggiornamento"}
                    </button>
                  </div>
                </div>
              </article>
            );
          }) : (
            <EmptyState icon="🧰" title="Nessun ticket attivo" description="Quando aprirai un nuovo ticket, potrai assegnarlo e seguirlo da qui." />
          )}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Storico ticket</h2>
          <div className="mt-4">
            <DataTable<TicketRow>
              columns={ticketColumns}
              data={ticketRows}
              rowKey={(row) => row.id}
              searchable
              searchPlaceholder="Cerca ticket, proprietà o categoria…"
              emptyMessage="Nessun ticket registrato."
            />
          </div>
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Piano preventivo</h2>
            <div className="mt-4 grid gap-4">
              <FormField
                label="Proprietà"
                type="select"
                value={preventiveForm.propertyId}
                onChange={(event) => setPreventiveForm((prev) => ({ ...prev, propertyId: event.target.value }))}
                options={data.properties.map((property) => ({ value: property.id, label: property.name }))}
              />
              <FormField label="Task" value={preventiveForm.taskName} onChange={(event) => setPreventiveForm((prev) => ({ ...prev, taskName: event.target.value }))} required />
              <FormField
                label="Categoria"
                type="select"
                value={preventiveForm.category}
                onChange={(event) => setPreventiveForm((prev) => ({ ...prev, category: event.target.value as MaintenanceCategory }))}
                options={[
                  { value: "general", label: "Generale" },
                  { value: "plumbing", label: "Idraulica" },
                  { value: "electrical", label: "Elettricità" },
                  { value: "appliance", label: "Elettrodomestici" },
                  { value: "hvac", label: "Climatizzazione" },
                  { value: "structural", label: "Strutturale" },
                ]}
              />
              <FormField label="Intervallo giorni" type="number" value={preventiveForm.intervalDays} onChange={(event) => setPreventiveForm((prev) => ({ ...prev, intervalDays: event.target.value }))} />
              <FormField label="Prossima scadenza" type="date" value={preventiveForm.nextDueAt} onChange={(event) => setPreventiveForm((prev) => ({ ...prev, nextDueAt: event.target.value }))} />
              <FormField label="Note" type="textarea" rows={3} value={preventiveForm.notes} onChange={(event) => setPreventiveForm((prev) => ({ ...prev, notes: event.target.value }))} />
            </div>
            <button
              type="button"
              onClick={() => void createPreventiveSchedule()}
              disabled={submitting === "preventive"}
              className="mt-4 rounded-2xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting === "preventive" ? "Creo piano…" : "Aggiungi manutenzione preventiva"}
            </button>
          </section>

          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Scadenze imminenti</h2>
            <div className="mt-4 space-y-3">
              {(data.preventive ?? []).slice(0, 6).map((task) => (
                <div key={task.id} className="rounded-2xl border border-slate-100 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{task.taskName}</p>
                      <p className="text-xs text-slate-500">{propertyMap.get(task.propertyId) ?? task.propertyId} · ogni {task.intervalDays} giorni</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${task.nextDueAt && new Date(task.nextDueAt) < new Date() ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-600"}`}>
                      {task.nextDueAt ? new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short" }).format(new Date(task.nextDueAt)) : "Da pianificare"}
                    </span>
                  </div>
                </div>
              ))}
              {!data.preventive.length ? <p className="text-sm text-slate-500">Nessuna manutenzione preventiva pianificata.</p> : null}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  helper,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-50">{icon}</div>
      <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-950">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{helper}</p>
    </div>
  );
}
