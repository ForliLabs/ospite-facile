import { formatDate } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_TAX_RULES,
  calculateTouristTax,
  formatTaxAmount,
} from "@/lib/tax-calculator";

function getQuarter(date: Date) {
  return `${date.getFullYear()}-Q${Math.ceil((date.getMonth() + 1) / 3)}`;
}

export default async function TaxPage() {
  const [dbRules, records, reports] = await Promise.all([
    prisma.municipalityTaxRule.findMany({ orderBy: { municipality: "asc" } }),
    prisma.tassaDiSoggiorno.findMany({
      include: {
        booking: {
          include: { property: true },
        },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
    prisma.taxRemittanceReport.findMany({ orderBy: { quarter: "desc" } }),
  ]);

  const rules = dbRules.length ? dbRules : DEFAULT_TAX_RULES;
  const ruleMap = new Map(rules.map((rule) => [rule.municipality, rule]));

  const quarterlySummary = Array.from(
    records.reduce((map, record) => {
      const quarter = getQuarter(record.createdAt);
      const current = map.get(quarter) ?? { quarter, collected: 0, pending: 0, records: 0 };
      current.records += 1;
      if (record.status === "Incassata") {
        current.collected += record.totalTax;
      } else if (record.status !== "Versata") {
        current.pending += record.totalTax;
      }
      map.set(quarter, current);
      return map;
    }, new Map<string, { quarter: string; collected: number; pending: number; records: number }>())
  ).map(([, value]) => ({
    ...value,
    report: reports.find((report) => report.quarter === value.quarter),
  }));

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Feature 6 · Tassa di soggiorno calculator & tracker
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Tassa di soggiorno</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Regole comunali, stato incasso per prenotazione e riepilogo trimestrale per la rendicontazione amministrativa.
        </p>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Regole comunali attive</h2>
            <p className="text-sm text-slate-500">Tariffe ufficiali e limiti notti per i comuni gestiti nel portfolio.</p>
          </div>
          <p className="text-sm text-slate-500">{rules.length} comuni configurati</p>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full text-left text-sm text-slate-600">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="pb-3 pr-4">Comune</th>
                <th className="pb-3 pr-4">Tariffa</th>
                <th className="pb-3 pr-4">Max notti</th>
                <th className="pb-3 pr-4">Esenzione bambini</th>
                <th className="pb-3">Stato</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule.municipality} className="border-b border-slate-100 last:border-0">
                  <td className="py-4 pr-4 font-medium text-slate-900">{rule.municipality}</td>
                  <td className="py-4 pr-4">{formatTaxAmount(rule.ratePerPerson)}</td>
                  <td className="py-4 pr-4">{rule.maxNights}</td>
                  <td className="py-4 pr-4">sotto {rule.childExemptAge} anni</td>
                  <td className="py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${rule.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                      {rule.isActive ? "Attiva" : "Disattiva"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Stato tassa per prenotazione</h2>
          <div className="mt-4 space-y-3">
            {records.map((record) => {
              const rule = ruleMap.get(record.municipality) ?? DEFAULT_TAX_RULES.find((item) => item.municipality === record.municipality);
              const calculation = calculateTouristTax(
                record.municipality,
                record.totalGuests,
                record.nights,
                record.exemptGuests,
                rule
              );

              return (
                <article key={record.id} className="rounded-2xl border border-slate-100 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{record.booking.guestName}</p>
                      <p className="text-sm text-slate-500">{record.booking.property.name}</p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        record.status === "Incassata"
                          ? "bg-emerald-50 text-emerald-700"
                          : record.status === "Versata"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {record.status === "Incassata" ? "Riscossa" : record.status === "Versata" ? "Versata" : "Da riscuotere"}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-3 text-sm text-slate-600">
                    <div className="rounded-xl bg-slate-50 px-3 py-3">
                      <p className="text-slate-400">Importo</p>
                      <p className="mt-1 font-semibold text-slate-900">{formatTaxAmount(record.totalTax)}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3 py-3">
                      <p className="text-slate-400">Comune</p>
                      <p className="mt-1 font-semibold text-slate-900">{record.municipality}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3 py-3">
                      <p className="text-slate-400">Calcolo</p>
                      <p className="mt-1 font-semibold text-slate-900">{calculation.breakdown}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Riepilogo trimestrale</h2>
          <div className="mt-4 space-y-3">
            {quarterlySummary.map((summary) => (
              <article key={summary.quarter} className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-slate-900">{summary.quarter}</p>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${summary.report ? "bg-indigo-50 text-indigo-700" : "bg-amber-50 text-amber-700"}`}>
                    {summary.report?.status ?? "Bozza"}
                  </span>
                </div>
                <p className="mt-3">Incassato: {formatTaxAmount(summary.collected)}</p>
                <p>Da versare: {formatTaxAmount(summary.pending)}</p>
                <p>Movimenti: {summary.records}</p>
                <p className="mt-2 text-slate-400">
                  {summary.report?.submittedAt
                    ? `Inviato il ${formatDate(summary.report.submittedAt.toISOString())}`
                    : "Report ancora da inviare al comune"}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
