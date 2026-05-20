"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { FormField, StatusBadge } from "@/components/ui";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui-states";
import { useToast } from "@/components/ui/toast";
import { formatEUR } from "@/lib/owner-reporting";
import { FileSpreadsheet, ReceiptText, Users } from "lucide-react";

interface PropertyOption {
  id: string;
  name: string;
  city: string;
}

interface OwnerReportApi {
  id: string;
  period: string;
  grossRevenue: number;
  otaCommissions: number;
  cleaningCosts: number;
  maintenanceCosts: number;
  supplyCosts: number;
  taxCollected: number;
  managerCommission: number;
  netOwnerPayout: number;
  status: string;
  sentAt: string | null;
  createdAt: string;
}

interface OwnerInvoiceApi {
  id: string;
  invoiceNumber: string;
  period: string;
  amount: number;
  vatAmount: number;
  totalAmount: number;
  tipoDocumento: string;
  sdiStatus: string;
  createdAt: string;
  sentAt: string | null;
}

interface OwnerProfileApi {
  id: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  partitaIva: string;
  codiceFiscale: string;
  address: string;
  commissionType: "percent" | "fixed";
  commissionValue: number;
  propertyIds: string[];
  properties: PropertyOption[];
  reports: OwnerReportApi[];
  invoices: OwnerInvoiceApi[];
}

interface OwnerReportsResponse {
  properties: PropertyOption[];
  owners: OwnerProfileApi[];
}

const reportStatusVariants: Record<string, "info" | "warning" | "success" | "neutral"> = {
  draft: "neutral",
  generated: "info",
  sent: "success",
};

const invoiceStatusVariants: Record<string, "neutral" | "info" | "warning" | "success" | "error"> = {
  draft: "neutral",
  generated: "info",
  sent: "warning",
  delivered: "success",
  accepted: "success",
  rejected: "error",
};

function getCurrentPeriod() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatPeriod(period: string) {
  const [year, month] = period.split("-");
  const months = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];
  return `${months[Math.max(0, Number(month) - 1)] ?? month} ${year}`;
}

export default function OwnerReportsPage() {
  const [data, setData] = useState<OwnerReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [ownerForm, setOwnerForm] = useState({
    ownerName: "",
    ownerEmail: "",
    ownerPhone: "",
    partitaIva: "",
    codiceFiscale: "",
    address: "",
    commissionType: "percent" as "percent" | "fixed",
    commissionValue: "15",
    propertyIds: [] as string[],
  });
  const [periodByOwner, setPeriodByOwner] = useState<Record<string, string>>({});
  const [invoiceStatusById, setInvoiceStatusById] = useState<Record<string, string>>({});
  const { pushToast } = useToast();
  const currentPeriod = useMemo(() => getCurrentPeriod(), []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/owner-reports", { cache: "no-store" });
      const payload = (await response.json()) as OwnerReportsResponse | { error?: string };
      if (!response.ok || !("owners" in payload)) {
        throw new Error("error" in payload ? payload.error : "Impossibile caricare i report proprietari.");
      }

      setData(payload);
      setOwnerForm((prev) => ({
        ...prev,
        propertyIds: prev.propertyIds.length ? prev.propertyIds : payload.properties.slice(0, 1).map((property) => property.id),
      }));
      setPeriodByOwner(
        Object.fromEntries(
          payload.owners.map((owner) => [owner.id, owner.reports[0]?.period ?? currentPeriod])
        )
      );
      setInvoiceStatusById(
        Object.fromEntries(
          payload.owners.flatMap((owner) => owner.invoices.map((invoice) => [invoice.id, invoice.sdiStatus]))
        )
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Errore inatteso.");
    } finally {
      setLoading(false);
    }
  }, [currentPeriod]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const generatedThisPeriod = useMemo(
    () => data?.owners.flatMap((owner) => owner.reports).filter((report) => report.period === currentPeriod).length ?? 0,
    [currentPeriod, data?.owners]
  );
  const openInvoices = useMemo(
    () => data?.owners.flatMap((owner) => owner.invoices).filter((invoice) => !["accepted", "delivered"].includes(invoice.sdiStatus)).length ?? 0,
    [data?.owners]
  );

  async function createOwner() {
    if (!ownerForm.ownerName.trim()) {
      pushToast({ title: "Proprietario incompleto", description: "Inserisci almeno il nome del proprietario.", variant: "error" });
      return;
    }

    setCreating(true);
    try {
      const response = await fetch("/api/owner-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_owner",
          ...ownerForm,
          commissionValue: Number(ownerForm.commissionValue) || 0,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile creare il proprietario.");
      }

      pushToast({ title: "Proprietario salvato", variant: "success" });
      setOwnerForm({
        ownerName: "",
        ownerEmail: "",
        ownerPhone: "",
        partitaIva: "",
        codiceFiscale: "",
        address: "",
        commissionType: "percent",
        commissionValue: "15",
        propertyIds: data?.properties.slice(0, 1).map((property) => property.id) ?? [],
      });
      await loadData();
    } catch (submitError) {
      pushToast({
        title: "Creazione non riuscita",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setCreating(false);
    }
  }

  async function runOwnerAction(ownerId: string, action: "generate_report" | "generate_invoice") {
    const period = periodByOwner[ownerId] ?? currentPeriod;
    setBusyKey(`${action}:${ownerId}`);
    try {
      const response = await fetch("/api/owner-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ownerProfileId: ownerId, period }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Operazione non riuscita.");
      }

      pushToast({
        title: action === "generate_report" ? "Report generato" : "Fattura generata",
        description: `Periodo ${formatPeriod(period)}`,
        variant: "success",
      });
      await loadData();
    } catch (submitError) {
      pushToast({
        title: action === "generate_report" ? "Report non generato" : "Fattura non generata",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function markReportSent(reportId: string) {
    setBusyKey(`report:${reportId}`);
    try {
      const response = await fetch("/api/owner-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_report_sent", reportId }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile aggiornare il report.");
      }

      pushToast({ title: "Report segnato come inviato", variant: "success" });
      await loadData();
    } catch (submitError) {
      pushToast({
        title: "Aggiornamento non riuscito",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function updateInvoiceStatus(invoiceId: string) {
    const status = invoiceStatusById[invoiceId];
    setBusyKey(`invoice:${invoiceId}`);
    try {
      const response = await fetch("/api/owner-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_invoice_status", invoiceId, status }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile aggiornare la fattura.");
      }

      pushToast({ title: "Stato SDI aggiornato", variant: "success" });
      await loadData();
    } catch (submitError) {
      pushToast({
        title: "Aggiornamento fattura non riuscito",
        description: submitError instanceof Error ? submitError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setBusyKey(null);
    }
  }

  if (loading) {
    return <LoadingState message="Carico proprietari, report mensili e fatture SDI…" />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadData()} />;
  }

  if (!data?.properties.length) {
    return (
      <EmptyState
        icon="🏠"
        title="Servono prima le proprietà"
        description="Assegna almeno una proprietà al tuo account per generare report e fatture ai proprietari."
        actionHref="/dashboard/properties/new"
        actionLabel="Crea proprietà"
      />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Report Proprietari &amp; Fatturazione</h1>
        <p className="mt-2 text-sm text-slate-500">
          Portfolio proprietari reale, generazione report mensili e avanzamento SDI direttamente dal workspace.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard icon={<Users className="h-5 w-5 text-indigo-600" />} label="Proprietari attivi" value={String(data.owners.length)} helper="anagrafiche con proprietà collegate" />
        <MetricCard icon={<FileSpreadsheet className="h-5 w-5 text-emerald-600" />} label="Report del mese" value={String(generatedThisPeriod)} helper={`periodo ${formatPeriod(currentPeriod)}`} />
        <MetricCard icon={<ReceiptText className="h-5 w-5 text-amber-600" />} label="Fatture aperte" value={String(openInvoices)} helper="stati SDI ancora da chiudere" />
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Nuovo proprietario</h2>
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Nome" value={ownerForm.ownerName} onChange={(event) => setOwnerForm((prev) => ({ ...prev, ownerName: event.target.value }))} required />
            <FormField label="Email" type="email" value={ownerForm.ownerEmail} onChange={(event) => setOwnerForm((prev) => ({ ...prev, ownerEmail: event.target.value }))} />
            <FormField label="Telefono" type="tel" value={ownerForm.ownerPhone} onChange={(event) => setOwnerForm((prev) => ({ ...prev, ownerPhone: event.target.value }))} />
            <FormField label="Indirizzo" value={ownerForm.address} onChange={(event) => setOwnerForm((prev) => ({ ...prev, address: event.target.value }))} />
            <FormField label="P.IVA" value={ownerForm.partitaIva} onChange={(event) => setOwnerForm((prev) => ({ ...prev, partitaIva: event.target.value }))} />
            <FormField label="Codice fiscale" value={ownerForm.codiceFiscale} onChange={(event) => setOwnerForm((prev) => ({ ...prev, codiceFiscale: event.target.value }))} />
            <FormField
              label="Tipo commissione"
              type="select"
              value={ownerForm.commissionType}
              onChange={(event) => setOwnerForm((prev) => ({ ...prev, commissionType: event.target.value as "percent" | "fixed" }))}
              options={[
                { value: "percent", label: "% sul netto" },
                { value: "fixed", label: "Importo fisso" },
              ]}
            />
            <FormField label={ownerForm.commissionType === "percent" ? "Commissione (%)" : "Commissione (€)"} type="number" value={ownerForm.commissionValue} onChange={(event) => setOwnerForm((prev) => ({ ...prev, commissionValue: event.target.value }))} />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Proprietà assegnate</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {data.properties.map((property) => {
                const selected = ownerForm.propertyIds.includes(property.id);
                return (
                  <button
                    key={property.id}
                    type="button"
                    onClick={() =>
                      setOwnerForm((prev) => ({
                        ...prev,
                        propertyIds: selected
                          ? prev.propertyIds.filter((id) => id !== property.id)
                          : [...prev.propertyIds, property.id],
                      }))
                    }
                    className={`rounded-full px-3 py-2 text-xs font-semibold transition ${selected ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"}`}
                  >
                    {property.name}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-slate-500">Assegna almeno una proprietà per permettere il calcolo automatico dei report.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void createOwner()}
          disabled={creating}
          className="mt-4 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {creating ? "Creo proprietario…" : "Crea proprietario"}
        </button>
      </section>

      <section className="space-y-6">
        {data.owners.length ? data.owners.map((owner) => {
          const selectedPeriod = periodByOwner[owner.id] ?? owner.reports[0]?.period ?? currentPeriod;
          const latestReport = owner.reports.find((report) => report.period === selectedPeriod) ?? owner.reports[0] ?? null;

          return (
            <article key={owner.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-semibold text-slate-900">{owner.ownerName}</h2>
                    <StatusBadge
                      label={owner.commissionType === "percent" ? `${owner.commissionValue}% sul netto` : `${formatEUR(owner.commissionValue)} fissi`}
                      variant="info"
                    />
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{owner.ownerEmail || "Email non impostata"} · {owner.ownerPhone || "Telefono non impostato"}</p>
                  <p className="mt-1 text-xs text-slate-400">P.IVA: {owner.partitaIva || "—"} · CF: {owner.codiceFiscale || "—"}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {owner.properties.length ? owner.properties.map((property) => (
                      <span key={property.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        {property.name}
                      </span>
                    )) : (
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">Nessuna proprietà assegnata</span>
                    )}
                  </div>
                </div>

                <div className="grid w-full gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 xl:max-w-md">
                  <FormField
                    label="Periodo operativo"
                    value={selectedPeriod}
                    onChange={(event) => setPeriodByOwner((prev) => ({ ...prev, [owner.id]: event.target.value }))}
                    placeholder="2026-01"
                    hint="Formato YYYY-MM"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => void runOwnerAction(owner.id, "generate_report")}
                      disabled={busyKey === `generate_report:${owner.id}`}
                      className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busyKey === `generate_report:${owner.id}` ? "Genero report…" : "Genera report"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void runOwnerAction(owner.id, "generate_invoice")}
                      disabled={busyKey === `generate_invoice:${owner.id}`}
                      className="rounded-2xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busyKey === `generate_invoice:${owner.id}` ? "Genero fattura…" : "Genera fattura"}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                <section className="rounded-2xl bg-slate-50 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">Report mensile</h3>
                      <p className="mt-1 text-sm text-slate-500">{latestReport ? formatPeriod(latestReport.period) : "Nessun report generato"}</p>
                    </div>
                    {latestReport ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge label={latestReport.status} variant={reportStatusVariants[latestReport.status] ?? "neutral"} />
                        {latestReport.status !== "sent" ? (
                          <button
                            type="button"
                            onClick={() => void markReportSent(latestReport.id)}
                            disabled={busyKey === `report:${latestReport.id}`}
                            className="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Segna inviato
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  {latestReport ? (
                    <div className="mt-4 grid gap-3 md:grid-cols-4">
                      <ReportMetric label="Ricavo lordo" value={formatEUR(latestReport.grossRevenue)} tone="default" />
                      <ReportMetric label="Spese totali" value={formatEUR(latestReport.otaCommissions + latestReport.cleaningCosts + latestReport.maintenanceCosts + latestReport.supplyCosts)} tone="danger" />
                      <ReportMetric label="Commissione gestore" value={formatEUR(latestReport.managerCommission)} tone="info" />
                      <ReportMetric label="Netto proprietario" value={formatEUR(latestReport.netOwnerPayout)} tone="success" />
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">Genera il primo report per attivare il riepilogo mensile del proprietario.</p>
                  )}

                  {owner.reports.length > 1 ? (
                    <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm text-slate-600">
                      {owner.reports.slice(0, 4).map((report) => (
                        <div key={report.id} className="flex items-center justify-between rounded-xl bg-white px-4 py-3">
                          <span>{formatPeriod(report.period)}</span>
                          <div className="flex items-center gap-3">
                            <span className="font-medium text-slate-900">{formatEUR(report.netOwnerPayout)}</span>
                            <StatusBadge label={report.status} variant={reportStatusVariants[report.status] ?? "neutral"} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </section>

                <section className="rounded-2xl bg-slate-50 p-5">
                  <h3 className="text-base font-semibold text-slate-900">Fatture SDI</h3>
                  <div className="mt-4 space-y-3">
                    {owner.invoices.length ? owner.invoices.slice(0, 6).map((invoice) => (
                      <div key={invoice.id} className="rounded-xl bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-slate-900">{invoice.invoiceNumber || "Bozza fattura"}</p>
                            <p className="text-xs text-slate-500">{formatPeriod(invoice.period)} · {formatEUR(invoice.totalAmount)}</p>
                          </div>
                          <StatusBadge label={invoice.sdiStatus} variant={invoiceStatusVariants[invoice.sdiStatus] ?? "neutral"} />
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
                          <FormField
                            label="Stato SDI"
                            type="select"
                            value={invoiceStatusById[invoice.id] ?? invoice.sdiStatus}
                            onChange={(event) => setInvoiceStatusById((prev) => ({ ...prev, [invoice.id]: event.target.value }))}
                            options={[
                              { value: "draft", label: "Bozza" },
                              { value: "generated", label: "Generata" },
                              { value: "sent", label: "Inviata" },
                              { value: "delivered", label: "Consegnata" },
                              { value: "accepted", label: "Accettata" },
                              { value: "rejected", label: "Rifiutata" },
                            ]}
                          />
                          <div className="self-end">
                            <button
                              type="button"
                              onClick={() => void updateInvoiceStatus(invoice.id)}
                              disabled={busyKey === `invoice:${invoice.id}`}
                              className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              Salva stato
                            </button>
                          </div>
                        </div>
                      </div>
                    )) : (
                      <p className="text-sm text-slate-500">Nessuna fattura generata per questo proprietario.</p>
                    )}
                  </div>
                </section>
              </div>
            </article>
          );
        }) : (
          <EmptyState icon="🤝" title="Nessun proprietario configurato" description="Crea la prima anagrafica proprietario per iniziare a generare report e fatture." />
        )}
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

function ReportMetric({ label, value, tone }: { label: string; value: string; tone: "default" | "danger" | "info" | "success" }) {
  const className = tone === "danger"
    ? "text-rose-600"
    : tone === "info"
      ? "text-indigo-600"
      : tone === "success"
        ? "text-emerald-600"
        : "text-slate-900";

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs uppercase tracking-[0.15em] text-slate-400">{label}</p>
      <p className={`mt-2 text-lg font-semibold ${className}`}>{value}</p>
    </div>
  );
}
