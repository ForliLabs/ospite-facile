import { getSession } from "@/lib/auth";
import { calculatePortfolioSummary, getRevenueTimeSeries, generateRevenueForecast } from "@/lib/revenue-analytics";
import { StatCard } from "@/components/dashboard";
import { StatusBadge } from "@/components/ui/status-badge";
import { KPIChart } from "@/components/ui/kpi-chart";

export const dynamic = "force-dynamic";

function getCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatCurrency(amount: number): string {
  return `€${amount.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatPeriod(period: string): string {
  const [year, month] = period.split("-");
  const months = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];
  return `${months[parseInt(month, 10) - 1]} ${year}`;
}

export default async function AnalyticsDashboardPage() {
  const session = await getSession();
  const userId = session?.userId ?? "";
  const period = getCurrentPeriod();

  const [summary, timeSeries, forecast] = await Promise.all([
    calculatePortfolioSummary(userId, period),
    getRevenueTimeSeries(userId, 6),
    generateRevenueForecast(userId, 3),
  ]);

  const profitMargin = summary.totalRevenue > 0
    ? Math.round((summary.netProfit / summary.totalRevenue) * 100)
    : 0;

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Revenue Analytics & Forecasting
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
          Analisi finanziaria e previsioni
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Metriche reali calcolate dai dati di prenotazione. Occupancy, ADR, RevPAR, spese e utile netto per proprietà e portafoglio.
        </p>
      </section>

      {/* KPI Cards */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Ricavi totali"
          value={formatCurrency(summary.totalRevenue)}
          change={`${summary.properties.length} proprietà — ${formatPeriod(period)}`}
          trend="up"
        />
        <StatCard
          label="Spese totali"
          value={formatCurrency(summary.totalExpenses)}
          change="Pulizie, manutenzione, commissioni OTA"
          trend="neutral"
        />
        <StatCard
          label="Utile netto"
          value={formatCurrency(summary.netProfit)}
          change={`Margine: ${profitMargin}%`}
          trend={summary.netProfit >= 0 ? "up" : "down"}
        />
        <StatCard
          label="Occupazione media"
          value={`${summary.avgOccupancy.toFixed(1)}%`}
          change={`ADR: ${formatCurrency(summary.avgAdr)} — RevPAR: ${formatCurrency(summary.avgRevpar)}`}
          trend={summary.avgOccupancy >= 60 ? "up" : "neutral"}
        />
      </section>

      {/* Revenue Trend Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">📊 Trend ricavi (ultimi 6 mesi)</h2>
        <KPIChart
          title=""
          data={timeSeries.map((m) => ({
            label: formatPeriod(m.period),
            value: m.revenue,
          }))}
          formatValue={(v) => formatCurrency(v)}
        />
      </section>

      {/* Expense Breakdown + Occupancy */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Expense Breakdown */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">💸 Ripartizione spese</h2>
          {summary.totalExpenses > 0 ? (
            <KPIChart
              title=""
              type="horizontal-bar"
              data={[
                { label: "Commissioni OTA", value: summary.properties.reduce((s, p) => s + p.expenses.otaCommissions, 0) },
                { label: "Pulizie", value: summary.properties.reduce((s, p) => s + p.expenses.cleaning, 0) },
                { label: "Manutenzione", value: summary.properties.reduce((s, p) => s + p.expenses.maintenance, 0) },
                { label: "Tassa soggiorno", value: summary.properties.reduce((s, p) => s + p.expenses.touristTax, 0) },
                { label: "Forniture", value: summary.properties.reduce((s, p) => s + p.expenses.supplies, 0) },
              ].filter((d) => d.value > 0)}
              formatValue={(v) => formatCurrency(v)}
              color="bg-rose-400"
            />
          ) : (
            <p className="text-sm text-slate-400 py-8 text-center">Nessuna spesa registrata</p>
          )}
        </section>

        {/* Occupancy Trend */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">🏠 Occupazione trend</h2>
          <KPIChart
            title=""
            data={timeSeries.map((m) => ({
              label: formatPeriod(m.period),
              value: m.occupancy,
            }))}
            formatValue={(v) => `${v.toFixed(0)}%`}
            color="bg-emerald-500"
          />
        </section>
      </div>

      {/* Revenue Forecast */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">🔮 Previsione ricavi</h2>
        {forecast.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
            {forecast.map((f) => (
              <div key={f.period} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-600">{formatPeriod(f.period)}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{formatCurrency(f.projectedRevenue)}</p>
                <div className="mt-2 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Confermato</span>
                    <span className="font-medium text-emerald-600">{formatCurrency(f.confirmedRevenue)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Occupazione stimata</span>
                    <span className="font-medium text-slate-600">{f.projectedOccupancy}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Affidabilità</span>
                    <StatusBadge
                      label={`${Math.round(f.confidence * 100)}%`}
                      variant={f.confidence >= 0.7 ? "success" : f.confidence >= 0.4 ? "warning" : "neutral"}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-400 py-8 text-center">Dati insufficienti per la previsione</p>
        )}
        <p className="mt-4 text-xs text-slate-400 italic">
          * Previsione basata su prenotazioni confermate e trend storici. Consultare il proprio commercialista per decisioni finanziarie.
        </p>
      </section>

      {/* Per-Property Breakdown */}
      {summary.properties.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">🏢 Dettaglio per proprietà</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Proprietà</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Ricavi</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Spese</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Utile</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Occupazione</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">ADR</th>
                </tr>
              </thead>
              <tbody>
                {summary.properties.map((p) => (
                  <tr key={p.propertyId} className="border-b border-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{p.propertyName}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(p.revenue.total)}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(p.expenses.total)}</td>
                    <td className={`px-4 py-3 text-right font-medium ${p.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      {formatCurrency(p.netProfit)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{p.metrics.occupancyRate.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(p.metrics.adr)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
