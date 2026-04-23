import { formatEUR } from "@/lib/owner-reporting";

// Sample owner data for demo
const sampleOwners = [
  {
    id: "owner-1",
    ownerName: "Marco Rossi",
    ownerEmail: "marco.rossi@example.com",
    partitaIva: "IT01234567890",
    codiceFiscale: "RSSMRC70A01D704Z",
    commissionType: "percent" as const,
    commissionValue: 15,
    properties: ["Casa del Poeta", "Appartamento Saffi"],
    reports: [
      {
        period: "2026-01",
        grossRevenue: 4200,
        otaCommissions: 420,
        cleaningCosts: 360,
        maintenanceCosts: 150,
        supplyCosts: 85,
        taxCollected: 168,
        managerCommission: 477.75,
        netOwnerPayout: 2707.25,
        status: "generated",
      },
    ],
    invoices: [
      { invoiceNumber: "OF-2026-0001", period: "2026-01", amount: 477.75, vatAmount: 105.11, totalAmount: 582.86, sdiStatus: "delivered" },
    ],
  },
  {
    id: "owner-2",
    ownerName: "Laura Bianchi",
    ownerEmail: "laura.bianchi@example.com",
    partitaIva: "IT09876543210",
    codiceFiscale: "BNCLRA65P41D704H",
    commissionType: "percent" as const,
    commissionValue: 20,
    properties: ["Villa Bertinoro"],
    reports: [
      {
        period: "2026-01",
        grossRevenue: 3100,
        otaCommissions: 310,
        cleaningCosts: 240,
        maintenanceCosts: 0,
        supplyCosts: 55,
        taxCollected: 93,
        managerCommission: 499,
        netOwnerPayout: 1996,
        status: "sent",
      },
    ],
    invoices: [
      { invoiceNumber: "OF-2026-0002", period: "2026-01", amount: 499, vatAmount: 109.78, totalAmount: 608.78, sdiStatus: "accepted" },
    ],
  },
];

const sdiStatusLabels: Record<string, { label: string; color: string }> = {
  draft: { label: "Bozza", color: "bg-slate-100 text-slate-700" },
  generated: { label: "Generata", color: "bg-blue-100 text-blue-700" },
  sent: { label: "Inviata", color: "bg-amber-100 text-amber-700" },
  delivered: { label: "Consegnata", color: "bg-emerald-100 text-emerald-700" },
  accepted: { label: "Accettata", color: "bg-green-100 text-green-700" },
  rejected: { label: "Rifiutata", color: "bg-red-100 text-red-700" },
};

export default function OwnerReportsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Report Proprietari &amp; Fatturazione</h1>
        <p className="mt-2 text-sm text-slate-500">
          Report mensili automatici per proprietari, calcolo commissioni e fatturazione elettronica via SDI.
        </p>
      </div>

      {/* Owner Cards */}
      {sampleOwners.map((owner) => (
        <section key={owner.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{owner.ownerName}</h2>
              <p className="text-sm text-slate-500">{owner.ownerEmail}</p>
              <p className="mt-1 text-xs text-slate-400">P.IVA: {owner.partitaIva} · CF: {owner.codiceFiscale}</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              Commissione: {owner.commissionValue}% {owner.commissionType === "percent" ? "sul netto" : "fisso"}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {owner.properties.map((p) => (
              <span key={p} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{p}</span>
            ))}
          </div>

          {/* Monthly Report */}
          {owner.reports.map((report) => (
            <div key={report.period} className="mt-4 rounded-2xl bg-slate-50 p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">Report {report.period}</h3>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${report.status === "sent" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}>
                  {report.status === "sent" ? "Inviato" : "Generato"}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                <div>
                  <p className="text-slate-500">Ricavo lordo</p>
                  <p className="font-semibold text-slate-900">{formatEUR(report.grossRevenue)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Commissioni OTA</p>
                  <p className="font-semibold text-rose-600">-{formatEUR(report.otaCommissions)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Costi pulizia</p>
                  <p className="font-semibold text-rose-600">-{formatEUR(report.cleaningCosts)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Manutenzione</p>
                  <p className="font-semibold text-rose-600">-{formatEUR(report.maintenanceCosts)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Scorte</p>
                  <p className="font-semibold text-rose-600">-{formatEUR(report.supplyCosts)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Tassa soggiorno</p>
                  <p className="font-semibold text-slate-600">{formatEUR(report.taxCollected)}</p>
                </div>
                <div>
                  <p className="text-slate-500">Commissione gestore</p>
                  <p className="font-semibold text-indigo-600">{formatEUR(report.managerCommission)}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 px-3 py-2">
                  <p className="text-slate-500">Netto proprietario</p>
                  <p className="text-xl font-bold text-emerald-600">{formatEUR(report.netOwnerPayout)}</p>
                </div>
              </div>
            </div>
          ))}

          {/* E-Invoices */}
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-slate-700">Fatture elettroniche (SDI)</h3>
            <div className="mt-2 space-y-2">
              {owner.invoices.map((inv) => (
                <div key={inv.invoiceNumber} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{inv.invoiceNumber}</p>
                    <p className="text-xs text-slate-500">Periodo: {inv.period}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-600">{formatEUR(inv.totalAmount)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${sdiStatusLabels[inv.sdiStatus]?.color ?? "bg-slate-100 text-slate-700"}`}>
                      {sdiStatusLabels[inv.sdiStatus]?.label ?? inv.sdiStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
