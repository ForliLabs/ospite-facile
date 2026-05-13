"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/ui-states";
import { useToast } from "@/components/ui/toast";

export type PricingRuleView = {
  name: string;
  description: string;
  adjustmentLabel: string;
};

export type PricingSuggestionView = {
  id: string;
  date: string;
  currentRate: number;
  suggestedRate: number;
  reason: string;
  confidence: number;
  status: string;
};

export type PricingPropertyView = {
  id: string;
  name: string;
  city: string;
  nightlyRate: number;
  weekendRate: number;
  minNights: number;
  relevantEvents: string[];
  rules: PricingRuleView[];
  suggestions: PricingSuggestionView[];
};

export type EventCard = {
  name: string;
  category: string;
  location: string;
  startDate: string;
  endDate: string;
  priceImpact: number;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

function getDeltaColor(baseRate: number, suggestedRate: number) {
  if (suggestedRate > baseRate) return "bg-emerald-50 text-emerald-700";
  if (suggestedRate < baseRate) return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600";
}

export interface PricingWorkbenchProps {
  highlightedEvents: EventCard[];
  initialProperties: PricingPropertyView[];
}

export function PricingWorkbench({
  highlightedEvents,
  initialProperties,
}: PricingWorkbenchProps) {
  const [properties, setProperties] = useState(initialProperties);
  const [busySuggestionId, setBusySuggestionId] = useState<string | null>(null);
  const router = useRouter();
  const { pushToast } = useToast();

  const summary = useMemo(() => {
    const allSuggestions = properties.flatMap((property) => property.suggestions);
    return {
      properties: properties.length,
      pending: allSuggestions.filter((suggestion) => suggestion.status === "pending").length,
      applied: allSuggestions.filter((suggestion) => suggestion.status === "applied").length,
      avgConfidence: allSuggestions.length
        ? Math.round(
            allSuggestions.reduce((total, suggestion) => total + suggestion.confidence, 0) / allSuggestions.length * 100
          )
        : 0,
    };
  }, [properties]);

  async function mutateSuggestion(
    propertyId: string,
    suggestionId: string,
    action: "apply" | "dismiss"
  ) {
    setBusySuggestionId(suggestionId);

    try {
      const response = await fetch("/api/pricing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ suggestionId, action }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error ?? "Operazione non disponibile.");
      }

      const payload = (await response.json()) as {
        suggestion: PricingSuggestionView;
        property: { id: string; nightlyRate: number } | null;
      };

      setProperties((current) =>
        current.map((property) => {
          if (property.id !== propertyId) {
            return property;
          }

          const nextNightlyRate =
            action === "apply" && payload.property?.id === property.id
              ? payload.property.nightlyRate
              : property.nightlyRate;

          return {
            ...property,
            nightlyRate: nextNightlyRate,
            suggestions: property.suggestions.map((suggestion) => {
              if (suggestion.id === suggestionId) {
                return { ...suggestion, status: payload.suggestion.status, currentRate: nextNightlyRate };
              }

              if (action === "apply" && suggestion.status === "pending") {
                return { ...suggestion, currentRate: nextNightlyRate };
              }

              return suggestion;
            }),
          };
        })
      );

      pushToast({
        title: action === "apply" ? "Tariffa applicata" : "Suggerimento archiviato",
        description:
          action === "apply"
            ? "La tariffa base della proprietà è stata aggiornata."
            : "Il suggerimento non apparirà più nella coda operativa.",
        variant: "success",
      });
      router.refresh();
    } catch (error) {
      pushToast({
        title: "Operazione non completata",
        description: error instanceof Error ? error.message : "Riprova tra qualche secondo.",
        variant: "error",
      });
    } finally {
      setBusySuggestionId(null);
    }
  }

  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Proprietà con pricing" value={String(summary.properties)} helper="Portfolio con regole e suggerimenti attivi" />
        <SummaryCard label="Suggerimenti in coda" value={String(summary.pending)} helper="Da approvare o archiviare oggi" accent="text-indigo-600" />
        <SummaryCard label="Applicati" value={String(summary.applied)} helper="Regole già confermate in dashboard" accent="text-emerald-600" />
        <SummaryCard label="Confidenza media" value={`${summary.avgConfidence}%`} helper="Qualità media dei suggerimenti disponibili" accent="text-amber-600" />
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Driver di domanda locali</h2>
            <p className="text-sm text-slate-500">
              Eventi in Romagna che meritano attenzione nei prossimi cicli tariffari.
            </p>
          </div>
          <p className="text-sm text-slate-500">Eventi evidenziati: {highlightedEvents.length}</p>
        </div>

        {highlightedEvents.length ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {highlightedEvents.map((event) => (
              <article key={`${event.name}-${event.startDate}`} className="rounded-2xl border border-slate-100 p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
                  {event.category}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-slate-900">{event.name}</h3>
                <p className="mt-2 text-sm text-slate-500">{event.location}</p>
                <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  <p>
                    {formatDate(event.startDate)} → {formatDate(event.endDate)}
                  </p>
                  <p className="mt-2 font-semibold text-emerald-600">Impatto suggerito: +{event.priceImpact}%</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="📆"
            title="Nessun evento imminente"
            description="Aggiungi eventi locali per rendere più accurati i suggerimenti di prezzo." 
          />
        )}
      </section>

      {properties.length ? (
        <section className="space-y-6">
          {properties.map((property) => {
            const pendingSuggestions = property.suggestions.filter((suggestion) => suggestion.status === "pending");
            const appliedSuggestions = property.suggestions.filter((suggestion) => suggestion.status === "applied");

            return (
              <article key={property.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">{property.city}</p>
                    <h2 className="mt-2 text-2xl font-semibold text-slate-900">{property.name}</h2>
                    <p className="mt-2 text-sm text-slate-500">
                      Tariffa base {formatCurrency(property.nightlyRate)} · weekend {formatCurrency(property.weekendRate)} · soggiorno minimo {property.minNights} notti
                    </p>
                  </div>
                  <div className="rounded-2xl bg-indigo-50 px-4 py-4 text-sm text-indigo-700">
                    <p className="font-semibold">Eventi che incidono sulla proprietà</p>
                    <p className="mt-2">
                      {property.relevantEvents.length
                        ? property.relevantEvents.join(" · ")
                        : "Nessun evento diretto nei prossimi cicli"}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">Regole attive</h3>
                    <div className="mt-4 space-y-3">
                      {property.rules.length ? (
                        property.rules.map((rule) => (
                          <div key={`${property.id}-${rule.name}`} className="rounded-2xl border border-slate-100 p-4">
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="font-medium text-slate-900">{rule.name}</p>
                                <p className="text-sm text-slate-500">{rule.description}</p>
                              </div>
                              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                                {rule.adjustmentLabel}
                              </span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                          Nessuna regola attiva: il motore usa solo la tariffa base.
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">Coda suggerimenti operativi</h3>
                        <p className="text-sm text-slate-500">Applica o archivia le proposte sui prossimi 14 giorni.</p>
                      </div>
                      <p className="text-sm text-slate-500">
                        Pending {pendingSuggestions.length} · Applicati {appliedSuggestions.length}
                      </p>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {pendingSuggestions.length ? (
                        pendingSuggestions.map((suggestion) => {
                          const isBusy = busySuggestionId === suggestion.id;

                          return (
                            <div key={`${property.id}-${suggestion.date}`} className="rounded-2xl border border-slate-100 p-4">
                              <div className="flex items-center justify-between gap-3">
                                <p className="font-medium text-slate-900">{formatDate(suggestion.date)}</p>
                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getDeltaColor(suggestion.currentRate, suggestion.suggestedRate)}`}>
                                  {suggestion.suggestedRate > suggestion.currentRate
                                    ? "Aumento"
                                    : suggestion.suggestedRate < suggestion.currentRate
                                      ? "Sconto"
                                      : "Base"}
                                </span>
                              </div>
                              <p className="mt-3 text-sm text-slate-500">Tariffa attuale {formatCurrency(suggestion.currentRate)}</p>
                              <p className="mt-1 text-xl font-semibold text-slate-900">
                                {formatCurrency(suggestion.suggestedRate)}
                              </p>
                              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                                Confidenza {Math.round(suggestion.confidence * 100)}%
                              </p>
                              <p className="mt-3 text-xs leading-5 text-slate-500">{suggestion.reason}</p>
                              <div className="mt-4 flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => void mutateSuggestion(property.id, suggestion.id, "apply")}
                                  disabled={isBusy}
                                  className="inline-flex min-h-10 flex-1 items-center justify-center rounded-2xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                                >
                                  {isBusy ? "Aggiorno…" : "Applica"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void mutateSuggestion(property.id, suggestion.id, "dismiss")}
                                  disabled={isBusy}
                                  className="inline-flex min-h-10 items-center justify-center rounded-2xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                                >
                                  Ignora
                                </button>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="sm:col-span-2 xl:col-span-3">
                          <EmptyState
                            icon="📈"
                            title="Nessuna proposta in coda"
                            description="Le regole attive sono già state applicate oppure non ci sono variazioni consigliate per i prossimi giorni."
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <EmptyState
          icon="💶"
          title="Nessuna proprietà disponibile"
          description="Aggiungi almeno una proprietà per vedere regole, suggerimenti e driver locali di domanda."
        />
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  helper,
  accent = "text-slate-950",
}: {
  label: string;
  value: string;
  helper: string;
  accent?: string;
}) {
  return (
    <article className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${accent}`}>{value}</p>
      <p className="mt-2 text-sm text-slate-500">{helper}</p>
    </article>
  );
}
