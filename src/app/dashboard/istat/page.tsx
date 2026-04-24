import {
  NATIONALITY_LABELS,
  getAccommodationTypeLabel,
  getRegionalBenchmarks,
  generateComplianceDeadlines,
  getComplianceTypeLabel,
  getDeadlineStatusColor,
} from "@/lib/istat-reporting";
import { properties } from "@/lib/data";

// Sample ISTAT data
const sampleReports = [
  {
    id: "istat-1",
    propertyId: properties[0]?.id ?? "p1",
    propertyName: properties[0]?.name ?? "Proprietà 1",
    period: "2026-01",
    totalArrivals: 18,
    totalDepartures: 16,
    totalNights: 62,
    italianGuests: 12,
    foreignGuests: 6,
    nationalityBreakdown: { IT: 12, DE: 3, FR: 2, NL: 1 },
    accommodationType: "appartamento" as const,
    status: "generated",
  },
  {
    id: "istat-2",
    propertyId: properties[1]?.id ?? "p2",
    propertyName: properties[1]?.name ?? "Proprietà 2",
    period: "2026-01",
    totalArrivals: 12,
    totalDepartures: 11,
    totalNights: 38,
    italianGuests: 8,
    foreignGuests: 4,
    nationalityBreakdown: { IT: 8, GB: 2, CH: 1, US: 1 },
    accommodationType: "appartamento" as const,
    status: "submitted",
  },
];

const benchmarks = getRegionalBenchmarks();
const deadlines = properties.flatMap((p) => generateComplianceDeadlines(p.id));

export default function IstatPage() {
  const totalArrivals = sampleReports.reduce((sum, r) => sum + r.totalArrivals, 0);
  const totalNights = sampleReports.reduce((sum, r) => sum + r.totalNights, 0);
  const totalForeignPercent = sampleReports.reduce((sum, r) => sum + r.foreignGuests, 0) /
    Math.max(1, sampleReports.reduce((sum, r) => sum + r.italianGuests + r.foreignGuests, 0)) * 100;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">ISTAT &amp; Statistiche Regionali</h1>
        <p className="mt-2 text-sm text-slate-500">
          Generazione automatica modulo C/59, benchmark provinciali e calendario compliance unificato.
        </p>
      </div>

      {/* Stats */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Arrivi totali (mese)</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{totalArrivals}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Presenze totali</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{totalNights}</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Ospiti stranieri</p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">{totalForeignPercent.toFixed(0)}%</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Report generati</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{sampleReports.length}</p>
        </div>
      </section>

      {/* ISTAT Reports per Property */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Report ISTAT mensili</h2>
        {sampleReports.map((report) => (
          <article key={report.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900">{report.propertyName}</h3>
                <p className="text-sm text-slate-500">
                  Periodo: {report.period} · {getAccommodationTypeLabel(report.accommodationType)}
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                report.status === "submitted" ? "bg-emerald-100 text-emerald-700" :
                report.status === "generated" ? "bg-blue-100 text-blue-700" :
                "bg-slate-100 text-slate-700"
              }`}>
                {report.status === "submitted" ? "Inviato" : report.status === "generated" ? "Generato" : "Bozza"}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Arrivi</p>
                <p className="text-lg font-bold text-slate-900">{report.totalArrivals}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Partenze</p>
                <p className="text-lg font-bold text-slate-900">{report.totalDepartures}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Presenze</p>
                <p className="text-lg font-bold text-slate-900">{report.totalNights}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Stranieri</p>
                <p className="text-lg font-bold text-indigo-600">{report.foreignGuests}</p>
              </div>
            </div>

            {/* Nationality Breakdown */}
            <div className="mt-4">
              <p className="text-xs font-medium text-slate-500">Dettaglio nazionalità</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(report.nationalityBreakdown).map(([code, count]) => (
                  <span key={code} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                    {NATIONALITY_LABELS[code] ?? code}: {count}
                  </span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Benchmarks & Compliance Calendar */}
      <section className="grid gap-6 xl:grid-cols-2">
        {/* Regional Benchmarks */}
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Benchmark provinciale (FC)</h2>
          <p className="mt-1 text-sm text-slate-500">Confronta le tue performance con la media provinciale</p>
          <div className="mt-4 space-y-2">
            {benchmarks.slice(0, 6).map((bm) => (
              <div key={bm.period} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-sm">
                <span className="font-medium text-slate-700">{bm.period}</span>
                <div className="flex gap-4 text-xs text-slate-500">
                  <span>Occupazione: {bm.avgOccupancyRate.toFixed(0)}%</span>
                  <span>Soggiorno medio: {bm.avgStayDuration.toFixed(1)}gg</span>
                  <span>Stranieri: {bm.internationalPercent}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Compliance Calendar */}
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Calendario Compliance</h2>
          <p className="mt-1 text-sm text-slate-500">Tutte le scadenze: Alloggiati, Tassa, ISTAT, CIN</p>
          <div className="mt-4 space-y-2">
            {deadlines.slice(0, 8).map((deadline, i) => {
              const propertyName = properties.find((p) => p.id === deadline.propertyId)?.name ?? "Proprietà";
              return (
                <div key={i} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{deadline.description}</p>
                    <p className="text-xs text-slate-500">{propertyName}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">{deadline.dueDate}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${getDeadlineStatusColor(deadline.status)}`}>
                      {deadline.status === "pending" ? "In attesa" :
                       deadline.status === "completed" ? "Completato" :
                       deadline.status === "overdue" ? "Scaduto" : "Archiviato"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
