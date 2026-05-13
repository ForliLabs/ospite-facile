import { generateSampleTrends, computeChannelPerformance, runWhatIfScenario } from "@/lib/revenue-intelligence";
import { bookings, formatCurrency } from "@/lib/data";
import { SampleDataBanner } from "@/components/sample-data-banner";

// Build sample data from existing bookings
const bookingData = bookings.map((b) => ({
  totalAmount: b.totalAmount,
  channel: b.channel,
  startDate: b.startDate,
  endDate: b.endDate,
}));

const channelPerformance = computeChannelPerformance(bookingData);
const trends = generateSampleTrends(6);
const totalRevenue = bookingData.reduce((sum, b) => sum + b.totalAmount, 0);
const whatIf = runWhatIfScenario(totalRevenue, 10, "Aumento tariffe weekend +10%");

export default function RevenueIntelligencePage() {
  return (
    <div className="space-y-8">
      <SampleDataBanner />
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Revenue Intelligence</h1>
        <p className="mt-2 text-sm text-slate-500">
          Analisi cross-feature con P&amp;L per proprietà, RevPAR, ADR, ROI per canale e previsioni stagionali.
        </p>
      </div>

      {/* KPI Cards */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Ricavi totali</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{formatCurrency(totalRevenue)}</p>
          <p className="mt-2 text-sm font-medium text-emerald-600">Portfolio completo</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">RevPAR</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{formatCurrency(trends[trends.length - 1]?.adr ?? 0)}</p>
          <p className="mt-2 text-sm font-medium text-emerald-600">Revenue per camera disponibile</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Occupazione media</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{trends[trends.length - 1]?.occupancy ?? 0}%</p>
          <p className="mt-2 text-sm font-medium text-emerald-600">Ultimo mese</p>
        </div>
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Canale migliore</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">
            {channelPerformance.sort((a, b) => b.netPerNight - a.netPerNight)[0]?.channel ?? "N/D"}
          </p>
          <p className="mt-2 text-sm font-medium text-emerald-600">Margine netto/notte più alto</p>
        </div>
      </section>

      {/* Channel Performance */}
      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Performance per canale</h2>
        <p className="mt-1 text-sm text-slate-500">Confronto netto delle commissioni OTA per canale</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left">
                <th className="pb-3 font-semibold text-slate-700">Canale</th>
                <th className="pb-3 font-semibold text-slate-700">Prenotazioni</th>
                <th className="pb-3 font-semibold text-slate-700">Ricavo lordo</th>
                <th className="pb-3 font-semibold text-slate-700">Commissione OTA</th>
                <th className="pb-3 font-semibold text-slate-700">Tariffa media</th>
                <th className="pb-3 font-semibold text-slate-700">Netto/notte</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {channelPerformance.map((ch) => (
                <tr key={ch.channel}>
                  <td className="py-3 font-medium text-slate-900">{ch.channel}</td>
                  <td className="py-3 text-slate-600">{ch.bookings}</td>
                  <td className="py-3 text-slate-600">{formatCurrency(ch.revenue)}</td>
                  <td className="py-3 text-rose-600">{formatCurrency(ch.commission)}</td>
                  <td className="py-3 text-slate-600">{formatCurrency(ch.avgRate)}</td>
                  <td className="py-3 font-semibold text-emerald-600">{formatCurrency(ch.netPerNight)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Monthly Trends */}
      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Trend mensile ricavi</h2>
          <div className="mt-4 space-y-3">
            {trends.map((t) => (
              <div key={t.period} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
                <span className="font-medium text-slate-700">{t.period}</span>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-slate-500">Occupazione: {t.occupancy}%</span>
                  <span className="font-semibold text-slate-900">{formatCurrency(t.revenue)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* What-If Simulator */}
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Simulatore &quot;What-If&quot;</h2>
          <p className="mt-1 text-sm text-slate-500">Proiezioni basate su scenari ipotetici</p>
          <div className="mt-4 rounded-2xl bg-indigo-50 p-5">
            <p className="text-sm font-medium text-indigo-700">{whatIf.description}</p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-indigo-500">Ricavo attuale</p>
                <p className="mt-1 text-xl font-bold text-slate-900">{formatCurrency(whatIf.currentRevenue)}</p>
              </div>
              <div>
                <p className="text-xs text-indigo-500">Ricavo proiettato</p>
                <p className="mt-1 text-xl font-bold text-emerald-600">{formatCurrency(whatIf.projectedRevenue)}</p>
              </div>
            </div>
            <div className="mt-3 rounded-xl bg-white px-4 py-3">
              <p className="text-sm text-slate-600">
                Differenza: <span className="font-semibold text-emerald-600">+{formatCurrency(whatIf.difference)}</span> ({whatIf.percentChange}%)
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
