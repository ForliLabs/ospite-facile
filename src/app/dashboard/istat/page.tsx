import {
  NATIONALITY_LABELS,
  getAccommodationTypeLabel,
  getRegionalBenchmarks,
  generateComplianceDeadlines,
  getComplianceTypeLabel,
} from "@/lib/istat-reporting";
import { properties } from "@/lib/data";
import { SampleDataBanner } from "@/components/sample-data-banner";
import { IstatTables, type DeadlineRow, type ReportRow } from "./istat-tables";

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

const reportStatusLabels: Record<string, string> = {
  submitted: "Inviato",
  generated: "Generato",
  draft: "Bozza",
};

const deadlineStatusLabels: Record<string, string> = {
  pending: "In attesa",
  completed: "Completato",
  overdue: "Scaduto",
  dismissed: "Archiviato",
};

export default function IstatPage() {
  const totalArrivals = sampleReports.reduce((sum, r) => sum + r.totalArrivals, 0);
  const totalNights = sampleReports.reduce((sum, r) => sum + r.totalNights, 0);
  const totalForeignPercent = sampleReports.reduce((sum, r) => sum + r.foreignGuests, 0) /
    Math.max(1, sampleReports.reduce((sum, r) => sum + r.italianGuests + r.foreignGuests, 0)) * 100;

  const reportRows: ReportRow[] = sampleReports.map((report) => ({
    id: report.id,
    propertyName: report.propertyName,
    period: report.period,
    accommodationTypeLabel: getAccommodationTypeLabel(report.accommodationType),
    totalArrivals: report.totalArrivals,
    totalDepartures: report.totalDepartures,
    totalNights: report.totalNights,
    foreignGuests: report.foreignGuests,
    status: report.status,
    statusLabel: reportStatusLabels[report.status] ?? report.status,
    nationalitySummary: Object.entries(report.nationalityBreakdown)
      .map(([code, count]) => `${NATIONALITY_LABELS[code] ?? code}: ${count}`)
      .join(" · "),
  }));

  const deadlineRows: DeadlineRow[] = deadlines.slice(0, 8).map((deadline, index) => ({
    id: `${deadline.propertyId}-${deadline.type}-${index}`,
    propertyName: properties.find((p) => p.id === deadline.propertyId)?.name ?? "Proprietà",
    complianceTypeLabel: getComplianceTypeLabel(deadline.type),
    description: deadline.description,
    dueDate: deadline.dueDate,
    status: deadline.status,
    statusLabel: deadlineStatusLabels[deadline.status] ?? deadline.status,
  }));

  return (
    <div className="space-y-8">
      <SampleDataBanner />
      <div>
        <h1 className="text-3xl font-bold text-slate-900">ISTAT &amp; Statistiche Regionali</h1>
        <p className="mt-2 text-sm text-slate-500">
          Generazione automatica modulo C/59, benchmark provinciali e calendario compliance unificato.
        </p>
      </div>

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

      <IstatTables reportRows={reportRows} deadlineRows={deadlineRows} />

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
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
      </section>
    </div>
  );
}
