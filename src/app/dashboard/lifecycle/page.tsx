import { StatusBadge } from "@/components/ui";
import { LIFECYCLE_STATES, getStateLabel, getNextTransitions } from "@/lib/booking-lifecycle";
import { bookings } from "@/lib/data";
import { SampleDataBanner } from "@/components/sample-data-banner";

const sampleLifecycles = bookings.slice(0, 4).map((booking, i) => ({
  id: `lc-${i + 1}`,
  bookingId: booking.id,
  guestName: booking.guestName,
  propertyId: booking.propertyId,
  state: LIFECYCLE_STATES[Math.min(i * 3, LIFECYCLE_STATES.length - 1)],
  automationMode: i === 0 ? "auto" : "suggest",
  events: [
    { fromState: "created", toState: "documents_pending", trigger: "auto", featureAction: "communication.sendTemplate('booking_confirmed')", status: "success", executedAt: "2026-01-15T10:00:00" },
    { fromState: "documents_pending", toState: "documents_received", trigger: "manual", featureAction: "documents.collect()", status: "success", executedAt: "2026-01-16T14:30:00" },
  ],
}));

function getLifecycleVariant(state: string): "info" | "warning" | "success" | "primary" | "neutral" {
  if (state === "documents_pending" || state === "tax_calculated" || state === "checked_out") return "warning";
  if (state === "documents_received" || state === "alloggiati_filed" || state === "cleaning_complete") return "success";
  if (state === "checked_in" || state === "review_requested") return "primary";
  if (state === "created" || state === "mid_stay") return "info";
  return "neutral";
}

function getAutomationVariant(mode: string): "success" | "warning" {
  return mode === "auto" ? "success" : "warning";
}

function getEventVariant(status: string): "success" | "error" | "neutral" {
  if (status === "success") return "success";
  if (status === "failed") return "error";
  return "neutral";
}

export default function LifecyclePage() {
  return (
    <div className="space-y-8">
      <SampleDataBanner />
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Orchestratore Ciclo di Vita</h1>
        <p className="mt-2 text-sm text-slate-500">
          Automazione completa del flusso prenotazione: dalla creazione all&apos;archiviazione con azioni automatiche su tutti i moduli.
        </p>
      </div>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Pipeline stati</h2>
        <p className="mt-1 text-sm text-slate-500">Flusso automatizzato per ogni prenotazione</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {LIFECYCLE_STATES.map((state, i) => (
            <div key={state} className="flex items-center gap-2">
              <StatusBadge label={getStateLabel(state)} variant={getLifecycleVariant(state)} dot />
              {i < LIFECYCLE_STATES.length - 1 && <span className="text-slate-300">→</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        {sampleLifecycles.map((lc) => {
          const currentIdx = LIFECYCLE_STATES.indexOf(lc.state as typeof LIFECYCLE_STATES[number]);
          const nextTransitions = getNextTransitions(lc.state as typeof LIFECYCLE_STATES[number]);

          return (
            <article key={lc.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-500">Prenotazione</p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">{lc.guestName}</h3>
                </div>
                <StatusBadge
                  label={lc.automationMode === "auto" ? "Automatico" : "Suggerisci"}
                  variant={getAutomationVariant(lc.automationMode)}
                  dot
                />
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Progresso</span>
                  <span>{Math.round((currentIdx / (LIFECYCLE_STATES.length - 1)) * 100)}%</span>
                </div>
                <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                  <div
                    className="h-2 rounded-full bg-indigo-500 transition-all"
                    style={{ width: `${(currentIdx / (LIFECYCLE_STATES.length - 1)) * 100}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">Stato attuale</p>
                <div className="mt-2">
                  <StatusBadge
                    label={getStateLabel(lc.state as typeof LIFECYCLE_STATES[number])}
                    variant={getLifecycleVariant(lc.state)}
                    dot
                  />
                </div>
                {nextTransitions.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs text-slate-500">Prossima azione:</p>
                    <p className="mt-1 text-sm font-medium text-indigo-600">{nextTransitions[0].action}</p>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <p className="text-xs font-medium text-slate-500">Cronologia eventi</p>
                <div className="mt-2 space-y-2">
                  {lc.events.map((event, i) => (
                    <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2 text-sm">
                      <StatusBadge label={event.status} variant={getEventVariant(event.status)} dot />
                      <span className="text-slate-600">{event.fromState} → {event.toState}</span>
                      <span className="ml-auto text-xs text-slate-400">{event.trigger}</span>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
