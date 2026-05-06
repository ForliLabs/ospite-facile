import Link from "next/link";
import { StatCard } from "@/components/dashboard";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  getMoonshotLab,
  getMoonshotStatusLabel,
  getMoonshotStatusVariant,
} from "@/lib/moonshots";

export const dynamic = "force-static";

export default function MoonshotsPage() {
  const lab = getMoonshotLab();

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-fuchsia-100 bg-gradient-to-r from-fuchsia-600 via-indigo-600 to-slate-950 p-8 text-white shadow-lg shadow-fuchsia-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-fuchsia-100">
          Moonshot Lab
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
          Il futuro di Ospite Facile non è un PMS migliore.
        </h1>
        <p className="mt-3 max-w-4xl text-sm text-fuchsia-100 sm:text-base">
          È un hospitality operating system agentico, locale e regolamentato: capace di orchestrare
          portafogli, identità ospiti, servizi sul territorio e compliance civica in un unico grafo.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-fuchsia-50">
          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5">
            {lab.features.length} moonshot attivati come prototipi
          </span>
          <Link
            href="/api/moonshots"
            className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 font-medium transition hover:bg-white/20"
          >
            API prototipi → /api/moonshots
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {lab.baseline.leverageCards.map((card) => (
          <StatCard
            key={card.label}
            label={card.label}
            value={card.value}
            change={card.detail}
            trend="up"
          />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Lettura architetturale</h2>
          <p className="mt-2 text-sm text-slate-600">{lab.baseline.headline}</p>
          <div className="mt-4 space-y-3">
            {lab.baseline.latentCapabilities.map((item) => (
              <div key={item} className="rounded-2xl bg-indigo-50/70 px-4 py-3 text-sm text-slate-700">
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-amber-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Vincoli da rispettare</h2>
          <div className="mt-4 space-y-3">
            {lab.baseline.constraints.map((item) => (
              <div key={item} className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-slate-700">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Innovation vectors</h2>
        <p className="mt-2 text-sm text-slate-500">
          I quattro vettori che possono spostare Ospite Facile da software verticale a
          infrastruttura di ospitalità regionale.
        </p>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {lab.innovationVectors.map((vector) => (
            <article key={vector.id} className="rounded-2xl border border-slate-100 p-5">
              <h3 className="text-base font-semibold text-slate-900">{vector.name}</h3>
              <p className="mt-2 text-sm text-slate-600">{vector.thesis}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {vector.leverage.map((item) => (
                  <span
                    key={item}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Segnali di mercato e concorrenza</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {lab.marketSignals.map((signal) => (
            <article key={signal.url} className="rounded-2xl border border-slate-100 p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-slate-900">{signal.title}</h3>
                <StatusBadge
                  label={signal.category}
                  variant={
                    signal.category === "regulation"
                      ? "warning"
                      : signal.category === "market"
                        ? "success"
                        : "info"
                  }
                />
              </div>
              <p className="mt-2 text-sm text-slate-600">{signal.insight}</p>
              <Link
                href={signal.url}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex text-sm font-medium text-indigo-600 hover:text-indigo-800"
              >
                Fonte ↗
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        {lab.features.map((feature) => (
          <article key={feature.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-4xl">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    label={getMoonshotStatusLabel(feature.status)}
                    variant={getMoonshotStatusVariant(feature.status)}
                    dot
                  />
                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    {feature.horizon}
                  </span>
                </div>
                <h2 className="mt-3 text-2xl font-bold text-slate-900">{feature.name}</h2>
                <p className="mt-3 text-sm text-slate-700">{feature.thesis}</p>
                <p className="mt-3 text-sm text-slate-500">Perché ora: {feature.whyNow}</p>
              </div>
              <Link
                href={`/api/moonshots?feature=${feature.id}`}
                className="inline-flex rounded-full border border-indigo-100 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100"
              >
                JSON prototype
              </Link>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {feature.metrics.map((metric) => (
                <div key={metric.label} className="rounded-2xl bg-slate-50 px-4 py-4">
                  <p className="text-sm font-medium text-slate-500">{metric.label}</p>
                  <p className="mt-2 text-2xl font-bold text-slate-950">{metric.value}</p>
                  <p className="mt-2 text-sm text-slate-500">{metric.detail}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Full spec
                  </h3>
                  <div className="mt-3 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-100 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                        Utenti
                      </p>
                      <ul className="mt-3 space-y-2 text-sm text-slate-700">
                        {feature.spec.users.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl border border-slate-100 p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                        Problema
                      </p>
                      <p className="mt-3 text-sm text-slate-700">{feature.spec.problem}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-100 p-4 lg:col-span-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                        Soluzione
                      </p>
                      <p className="mt-3 text-sm text-slate-700">{feature.spec.solution}</p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-2xl border border-slate-100 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Workflow chiave
                    </p>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {feature.spec.workflows.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-slate-100 p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                      Prima ondata
                    </p>
                    <ul className="mt-3 space-y-2 text-sm text-slate-700">
                      {feature.spec.firstWave.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-500">
                    Moduli prototipati
                  </p>
                  <ul className="mt-3 space-y-2 text-sm text-slate-700">
                    {feature.prototypeModules.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Leverage repository
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {feature.leverage.map((item) => (
                      <span key={item} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Dipendenze
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {feature.dependencies.length === 0 ? (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                        Foundation bet
                      </span>
                    ) : (
                      feature.dependencies.map((item) => (
                        <span key={item} className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                          {item}
                        </span>
                      ))
                    )}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Moat
                  </p>
                  <ul className="mt-3 space-y-2 text-sm text-slate-700">
                    {feature.spec.moat.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-500">
                    Rischi da governare
                  </p>
                  <ul className="mt-3 space-y-2 text-sm text-slate-700">
                    {feature.spec.risks.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Build sequence</h2>
          <div className="mt-4 space-y-3">
            {lab.buildSequence.map((step) => {
              const feature = lab.features.find((item) => item.id === step.featureId);
              return (
                <div key={step.phase} className="rounded-2xl border border-slate-100 px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    {step.phase}
                  </p>
                  <p className="mt-2 font-semibold text-slate-900">{feature?.name ?? step.featureId}</p>
                  <p className="mt-2 text-sm text-slate-600">{step.objective}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Dependency graph</h2>
          <div className="mt-4 space-y-3">
            {lab.dependencyGraph.map((edge) => (
              <div key={`${edge.from}-${edge.to}`} className="rounded-2xl bg-slate-50 px-4 py-4">
                <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-indigo-700">{edge.from}</span>
                  <span>→</span>
                  <span className="rounded-full bg-fuchsia-50 px-3 py-1 text-fuchsia-700">{edge.to}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{edge.reason}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
