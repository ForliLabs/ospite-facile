"use client";

import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { FormField } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { Dropdown } from "@/components/ui/dropdown";
import { KPIChart } from "@/components/ui/kpi-chart";
import { Timeline } from "@/components/ui/timeline";
import { CardSkeleton, TableSkeleton } from "@/components/ui/loading-skeleton";
import { ErrorBoundary } from "@/components/ui/error-boundary";

interface SampleRow {
  id: string;
  name: string;
  status: string;
  revenue: number;
  [key: string]: unknown;
}

const sampleData: SampleRow[] = [
  { id: "1", name: "Appartamento Centro", status: "occupato", revenue: 2400 },
  { id: "2", name: "Villa Bertinoro", status: "libero", revenue: 3200 },
  { id: "3", name: "Loft Stazione", status: "pulizia", revenue: 1800 },
  { id: "4", name: "Bilocale Parco", status: "occupato", revenue: 1500 },
  { id: "5", name: "Attico Panoramico", status: "libero", revenue: 4100 },
];

const columns: Column<SampleRow>[] = [
  { key: "name", header: "Proprietà", sortable: true },
  {
    key: "status",
    header: "Stato",
    render: (row) => (
      <StatusBadge
        label={row.status}
        variant={row.status === "occupato" ? "success" : row.status === "pulizia" ? "warning" : "neutral"}
        dot
      />
    ),
  },
  {
    key: "revenue",
    header: "Ricavi (€)",
    sortable: true,
    render: (row) => `€${row.revenue.toLocaleString("it-IT")}`,
  },
];

export default function ComponentShowcasePage() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">🎨 Component Library</h1>
        <p className="mt-2 text-slate-500">Ospite Facile Design System — Iteration 4</p>
      </div>

      {/* DataTable */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">DataTable</h2>
        <DataTable columns={columns} data={sampleData} rowKey={(r) => r.id} searchable pageSize={3} />
      </section>

      {/* StatusBadge */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">StatusBadge</h2>
        <div className="flex flex-wrap gap-2">
          <StatusBadge label="Attivo" variant="success" dot />
          <StatusBadge label="In attesa" variant="warning" dot />
          <StatusBadge label="Errore" variant="error" dot />
          <StatusBadge label="Info" variant="info" />
          <StatusBadge label="Neutro" variant="neutral" />
          <StatusBadge label="Primario" variant="primary" />
        </div>
      </section>

      {/* FormField */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">FormField</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="Nome proprietà" placeholder="Es. Appartamento Centro" required />
          <FormField label="Email" type="email" placeholder="host@example.com" hint="Email principale" />
          <FormField label="Note" type="textarea" placeholder="Istruzioni speciali..." />
          <FormField
            label="Canale"
            type="select"
            options={[
              { value: "airbnb", label: "Airbnb" },
              { value: "booking", label: "Booking.com" },
              { value: "direct", label: "Sito diretto" },
            ]}
          />
          <FormField label="Con errore" error="Questo campo è obbligatorio" required />
        </div>
      </section>

      {/* Modal */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">Modal</h2>
        <button
          onClick={() => setModalOpen(true)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Apri Modal
        </button>
        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Conferma azione" description="Sei sicuro di voler procedere?">
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={() => setModalOpen(false)} className="rounded-lg border px-4 py-2 text-sm">Annulla</button>
            <button onClick={() => setModalOpen(false)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white">Conferma</button>
          </div>
        </Modal>
      </section>

      {/* Tabs */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">Tabs</h2>
        <Tabs
          tabs={[
            { id: "overview", label: "Panoramica", badge: 3 },
            { id: "details", label: "Dettagli" },
            { id: "settings", label: "Impostazioni" },
          ]}
        >
          {(active) => (
            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              Contenuto tab: <strong>{active}</strong>
            </div>
          )}
        </Tabs>
      </section>

      {/* Dropdown */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">Dropdown</h2>
        <Dropdown
          trigger={
            <button className="rounded-lg border px-4 py-2 text-sm">Azioni ▾</button>
          }
          items={[
            { id: "edit", label: "Modifica" },
            { id: "duplicate", label: "Duplica" },
            { id: "delete", label: "Elimina", danger: true },
          ]}
          onSelect={() => {}}
        />
      </section>

      {/* KPIChart */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">KPIChart</h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border p-4">
            <KPIChart
              title="Ricavi mensili (€)"
              data={[
                { label: "Gen", value: 3200 },
                { label: "Feb", value: 2800 },
                { label: "Mar", value: 4100 },
                { label: "Apr", value: 3600 },
                { label: "Mag", value: 4800 },
              ]}
              formatValue={(v) => `€${v}`}
            />
          </div>
          <div className="rounded-2xl border p-4">
            <KPIChart
              title="Occupazione per canale"
              type="horizontal-bar"
              data={[
                { label: "Airbnb", value: 45 },
                { label: "Booking.com", value: 30 },
                { label: "Diretto", value: 25 },
              ]}
              formatValue={(v) => `${v}%`}
              color="bg-emerald-500"
            />
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">Timeline</h2>
        <div className="rounded-2xl border p-4">
          <Timeline
            items={[
              { id: "1", title: "Prenotazione creata", description: "Ospite: Marco Rossi", timestamp: "2 ore fa", status: "completed" },
              { id: "2", title: "Documenti ricevuti", timestamp: "1 ora fa", status: "completed" },
              { id: "3", title: "Alloggiati in corso", status: "active" },
              { id: "4", title: "Tassa da calcolare", status: "pending" },
            ]}
          />
        </div>
      </section>

      {/* Skeletons */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">Loading Skeletons</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <TableSkeleton rows={3} cols={4} />
      </section>

      {/* ErrorBoundary */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">ErrorBoundary</h2>
        <ErrorBoundary>
          <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
            ✅ Questo contenuto è protetto da ErrorBoundary
          </div>
        </ErrorBoundary>
      </section>
    </div>
  );
}
