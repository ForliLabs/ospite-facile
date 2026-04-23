import { LIFECYCLE_STATES, getStateLabel, getStateColor, getNextTransitions } from "@/lib/booking-lifecycle";
import { bookings } from "@/lib/data";

// Simulated lifecycle data for demo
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

export default function LifecyclePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Orchestratore Ciclo di Vita</h1>
        <p className="mt-2 text-sm text-slate-500">
          Automazione completa del flusso prenotazione: dalla creazione all&apos;archiviazione con azioni automatiche su tutti i moduli.
        </p>
      </div>

      {/* Pipeline Overview */}
      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Pipeline stati</h2>
        <p className="mt-1 text-sm text-slate-500">Flusso automatizzato per ogni prenotazione</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {LIFECYCLE_STATES.map((state, i) => (
            <div key={state} className="flex items-center gap-1">
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${getStateColor(state)}`}>
                {getStateLabel(state)}
              </span>
              {i < LIFECYCLE_STATES.length - 1 && <span className="text-slate-300">→</span>}
            </div>
          ))}
        </div>
      </section>

      {/* Active Lifecycles */}
      <section className="grid gap-6 xl:grid-cols-2">
        {sampleLifecycles.map((lc) => {
          const currentIdx = LIFECYCLE_STATES.indexOf(lc.state as typeof LIFECYCLE_STATES[number]);
          const nextTransitions = getNextTransitions(lc.state as typeof LIFECYCLE_STATES[number]);

          return (
            <article key={lc.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-500">Prenotazione</p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">{lc.guestName}</h3>
                </div>
                <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${lc.automationMode === "auto" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                  {lc.automationMode === "auto" ? "🤖 Automatico" : "👤 Suggerisci"}
                </span>
              </div>

              {/* Progress bar */}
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

              {/* Current State */}
              <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">Stato attuale</p>
                <span className={`mt-1 inline-flex rounded-full px-3 py-1 text-sm font-medium ${getStateColor(lc.state as typeof LIFECYCLE_STATES[number])}`}>
                  {getStateLabel(lc.state as typeof LIFECYCLE_STATES[number])}
                </span>
                {nextTransitions.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs text-slate-500">Prossima azione:</p>
                    <p className="mt-1 text-sm font-medium text-indigo-600">{nextTransitions[0].action}</p>
                  </div>
                )}
              </div>

              {/* Event Timeline */}
              <div className="mt-4">
                <p className="text-xs font-medium text-slate-500">Cronologia eventi</p>
                <div className="mt-2 space-y-2">
                  {lc.events.map((event, i) => (
                    <div key={i} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2 text-sm">
                      <span className={`h-2 w-2 rounded-full ${event.status === "success" ? "bg-emerald-500" : "bg-red-500"}`} />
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
