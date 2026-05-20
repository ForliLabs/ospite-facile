import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { calculatePortfolioSummary, getRevenueTimeSeries, generateRevenueForecast } from "@/lib/revenue-analytics";
import { StatCard } from "@/components/dashboard";
import { StatusBadge } from "@/components/ui/status-badge";
import { KPIChart } from "@/components/ui/kpi-chart";

export const dynamic = "force-dynamic";

interface AnalyticsDashboardPageProps {
  searchParams: Promise<{
    period?: string | string[];
    months?: string | string[];
    forecast?: string | string[];
  }>;
}

function getCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function getStringValue(value: string | string[] | undefined, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function clampNumber(value: string | string[] | undefined, fallback: number, min: number, max: number) {
  const parsed = Number(typeof value === "string" ? value : fallback);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function formatCurrency(amount: number): string {
  return `€${amount.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatPeriod(period: string): string {
  const [year, month] = period.split("-");
  const months = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];
  return `${months[parseInt(month, 10) - 1]} ${year}`;
}

export default async function AnalyticsDashboardPage({ searchParams }: AnalyticsDashboardPageProps) {
  const session = await requireAuth();
  const filters = await searchParams;
  const period = getStringValue(filters.period, getCurrentPeriod());
  const months = clampNumber(filters.months, 6, 3, 12);
  const forecastMonths = clampNumber(filters.forecast, 3, 1, 6);

  const [summary, timeSeries, forecast] = await Promise.all([
    calculatePortfolioSummary(session.userId, period),
    getRevenueTimeSeries(session.userId, months),
    generateRevenueForecast(session.userId, forecastMonths),
  ]);

  const profitMargin = summary.totalRevenue > 0
    ? Math.round((summary.netProfit / summary.totalRevenue) * 100)
    : 0;
  const bestProperty = [...summary.properties].sort((left, right) => right.netProfit - left.netProfit)[0] ?? null;
  const alertProperty = [...summary.properties].sort((left, right) => left.netProfit - right.netProfit)[0] ?? null;
  const operationalSignals = [
    summary.avgOccupancy < 55
      ? {
          title: "Occupazione sotto target",
          description: "Rivedi pricing e canali per alzare il tasso di occupazione del portafoglio.",
          href: "/dashboard/pricing",
          action: "Apri pricing",
        }
      : null,
    summary.totalExpenses > summary.totalRevenue * 0.35
      ? {
          title: "Spese operative alte",
          description: "Controlla manutenzione e scorte sulle proprietà che stanno comprimendo il margine.",
          href: "/dashboard/maintenance",
          action: "Rivedi costi operativi",
        }
      : null,
    forecast[0] && forecast[0].projectedRevenue < summary.totalRevenue * 0.8
      ? {
          title: "Forecast in rallentamento",
          description: "Prepara report proprietari e riallinea il piano ricavi dei prossimi mesi.",
          href: "/dashboard/owner-reports",
          action: "Apri owner reports",
        }
      : null,
  ].filter(Boolean) as Array<{ title: string; description: string; href: string; action: string }>;

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
              Revenue Analytics &amp; Forecasting
            </p>
            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Analisi finanziaria e previsioni</h1>
            <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
              Metriche reali calcolate dai dati di prenotazione. Occupancy, ADR, RevPAR, spese e utile netto per proprietà e portafoglio.
            </p>
          </div>
          <form className="grid gap-3 rounded-2xl bg-white/10 p-4 backdrop-blur sm:grid-cols-4 xl:min-w-[640px]">
            <label className="space-y-1 text-sm text-white">
              <span className="block text-xs uppercase tracking-[0.15em] text-indigo-100">Periodo</span>
              <input
                name="period"
                defaultValue={period}
                className="w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-indigo-100 focus:border-white focus:outline-none"
                placeholder="2026-01"
              />
            </label>
            <label className="space-y-1 text-sm text-white">
              <span className="block text-xs uppercase tracking-[0.15em] text-indigo-100">Trend</span>
              <select name="months" defaultValue={String(months)} className="w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white focus:border-white focus:outline-none">
                {[3, 6, 9, 12].map((value) => <option key={value} value={value} className="text-slate-900">{value} mesi</option>)}
              </select>
            </label>
            <label className="space-y-1 text-sm text-white">
              <span className="block text-xs uppercase tracking-[0.15em] text-indigo-100">Forecast</span>
              <select name="forecast" defaultValue={String(forecastMonths)} className="w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white focus:border-white focus:outline-none">
                {[1, 3, 6].map((value) => <option key={value} value={value} className="text-slate-900">{value} mesi</option>)}
              </select>
            </label>
            <button type="submit" className="self-end rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50">
              Aggiorna vista
            </button>
          </form>
        </div>
      </section>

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

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">📊 Trend ricavi</h2>
          <KPIChart
            title=""
            data={timeSeries.map((month) => ({
              label: formatPeriod(month.period),
              value: month.revenue,
            }))}
            formatValue={(value) => formatCurrency(value)}
          />
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-800">Azioni consigliate</h2>
          {operationalSignals.length ? operationalSignals.map((signal) => (
            <Link key={signal.title} href={signal.href} className="block rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 transition hover:border-indigo-200 hover:bg-indigo-50">
              <p className="text-sm font-semibold text-slate-900">{signal.title}</p>
              <p className="mt-1 text-sm text-slate-600">{signal.description}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-[0.15em] text-indigo-700">{signal.action}</p>
            </Link>
          )) : (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-700">
              Nessun alert operativo forte: portafoglio in equilibrio per il periodo selezionato.
            </div>
          )}
          <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            <p className="font-semibold text-slate-900">Periodo analizzato</p>
            <p className="mt-1">Trend ultimi {months} mesi · Forecast prossimo {forecastMonths} mesi.</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">💸 Ripartizione spese</h2>
          {summary.totalExpenses > 0 ? (
            <KPIChart
              title=""
              type="horizontal-bar"
              data={[
                { label: "Commissioni OTA", value: summary.properties.reduce((sum, property) => sum + property.expenses.otaCommissions, 0) },
                { label: "Pulizie", value: summary.properties.reduce((sum, property) => sum + property.expenses.cleaning, 0) },
                { label: "Manutenzione", value: summary.properties.reduce((sum, property) => sum + property.expenses.maintenance, 0) },
                { label: "Tassa soggiorno", value: summary.properties.reduce((sum, property) => sum + property.expenses.touristTax, 0) },
                { label: "Forniture", value: summary.properties.reduce((sum, property) => sum + property.expenses.supplies, 0) },
              ].filter((datum) => datum.value > 0)}
              formatValue={(value) => formatCurrency(value)}
              color="bg-rose-400"
            />
          ) : (
            <p className="py-8 text-center text-sm text-slate-400">Nessuna spesa registrata</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">🏠 Occupazione trend</h2>
          <KPIChart
            title=""
            data={timeSeries.map((month) => ({
              label: formatPeriod(month.period),
              value: month.occupancy,
            }))}
            formatValue={(value) => `${value.toFixed(0)}%`}
            color="bg-emerald-500"
          />
        </section>
      </div>

      <section className="grid gap-6 xl:grid-cols-3">
        <InsightCard
          title="Miglior contributore"
          value={bestProperty ? bestProperty.propertyName : "Nessuna proprietà"}
          helper={bestProperty ? `${formatCurrency(bestProperty.netProfit)} utile netto` : "Nessun dato disponibile"}
          variant="success"
        />
        <InsightCard
          title="Proprietà da attenzionare"
          value={alertProperty ? alertProperty.propertyName : "Nessuna proprietà"}
          helper={alertProperty ? `${formatCurrency(alertProperty.netProfit)} utile netto` : "Nessun dato disponibile"}
          variant={alertProperty && alertProperty.netProfit < 0 ? "danger" : "neutral"}
        />
        <InsightCard
          title="Forecast prossimo mese"
          value={forecast[0] ? formatCurrency(forecast[0].projectedRevenue) : "—"}
          helper={forecast[0] ? `${forecast[0].projectedOccupancy}% occupazione stimata` : "Dati insufficienti"}
          variant="info"
          badge={forecast[0] ? `${Math.round(forecast[0].confidence * 100)}% conf.` : undefined}
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-800">🔮 Previsione ricavi</h2>
          <Link href="/dashboard/owner-reports" className="rounded-full border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50">
            Apri owner reports
          </Link>
        </div>
        {forecast.length > 0 ? (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {forecast.map((item) => (
              <div key={item.period} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-600">{formatPeriod(item.period)}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{formatCurrency(item.projectedRevenue)}</p>
                <div className="mt-2 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Confermato</span>
                    <span className="font-medium text-emerald-600">{formatCurrency(item.confirmedRevenue)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Occupazione stimata</span>
                    <span className="font-medium text-slate-600">{item.projectedOccupancy}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Affidabilità</span>
                    <StatusBadge
                      label={`${Math.round(item.confidence * 100)}%`}
                      variant={item.confidence >= 0.7 ? "success" : item.confidence >= 0.4 ? "warning" : "neutral"}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-slate-400">Dati insufficienti per la previsione</p>
        )}
        <p className="mt-4 text-xs italic text-slate-400">
          * Previsione basata su prenotazioni confermate e trend storici. Consultare il proprio commercialista per decisioni finanziarie.
        </p>
      </section>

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
                {summary.properties.map((property) => (
                  <tr key={property.propertyId} className="border-b border-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{property.propertyName}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(property.revenue.total)}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(property.expenses.total)}</td>
                    <td className={`px-4 py-3 text-right font-medium ${property.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      {formatCurrency(property.netProfit)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{property.metrics.occupancyRate.toFixed(1)}%</td>
                    <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(property.metrics.adr)}</td>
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

function InsightCard({
  title,
  value,
  helper,
  variant,
  badge,
}: {
  title: string;
  value: string;
  helper: string;
  variant: "success" | "danger" | "neutral" | "info";
  badge?: string;
}) {
  const tone = variant === "success"
    ? "text-emerald-600"
    : variant === "danger"
      ? "text-rose-600"
      : variant === "info"
        ? "text-indigo-600"
        : "text-slate-900";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        {badge ? <StatusBadge label={badge} variant={variant === "success" ? "success" : variant === "danger" ? "error" : variant === "info" ? "info" : "neutral"} /> : null}
      </div>
      <p className={`mt-3 text-2xl font-bold ${tone}`}>{value}</p>
      <p className="mt-2 text-sm text-slate-500">{helper}</p>
    </div>
  );
}
