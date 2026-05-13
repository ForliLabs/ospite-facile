import Link from "next/link";
import { StatusBadge } from "@/components/ui";
import { LIFECYCLE_STATES, getStateLabel, getNextTransitions } from "@/lib/booking-lifecycle";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

function formatEventDate(date: Date): string {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default async function LifecyclePage() {
  const session = await requireAuth();

  const propertyIds = (
    await prisma.property.findMany({
      where: { userId: session.userId },
      select: { id: true },
    })
  ).map((p) => p.id);

  // Get booking IDs for this user's properties
  const userBookingIds = propertyIds.length
    ? (
        await prisma.booking.findMany({
          where: { propertyId: { in: propertyIds } },
          select: { id: true },
        })
      ).map((b) => b.id)
    : [];

  const lifecycles = userBookingIds.length
    ? await prisma.bookingLifecycle.findMany({
        where: {
          bookingId: { in: userBookingIds },
        },
        include: {
          events: {
            orderBy: { executedAt: "desc" },
            take: 10,
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 20,
      })
    : [];

  // Fetch booking details for display
  const bookingIds = lifecycles.map((lc) => lc.bookingId);
  const bookings = bookingIds.length
    ? await prisma.booking.findMany({
        where: { id: { in: bookingIds } },
        include: { property: { select: { name: true } } },
      })
    : [];
  const bookingMap = new Map(bookings.map((b) => [b.id, b]));

  const isEmpty = lifecycles.length === 0;

  // Summary stats
  const activeCount = lifecycles.filter((lc) => lc.state !== "archived").length;
  const needsAttentionCount = lifecycles.filter(
    (lc) => lc.errorState || ["documents_pending", "checked_out"].includes(lc.state)
  ).length;
  const archivedCount = lifecycles.filter((lc) => lc.state === "archived").length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Orchestratore Ciclo di Vita</h1>
        <p className="mt-2 text-sm text-slate-500">
          Automazione completa del flusso prenotazione: dalla creazione all&apos;archiviazione con azioni automatiche su tutti i moduli.
        </p>
      </div>

      {/* Pipeline overview — always visible */}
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

      {isEmpty ? (
        <section className="rounded-3xl border border-dashed border-indigo-200 bg-indigo-50 p-10 text-center">
          <span className="text-4xl">🔄</span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">Nessun ciclo di vita attivo</h2>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            Quando crei una prenotazione, il suo ciclo di vita viene avviato automaticamente e apparirà qui con il tracciamento degli stati e delle azioni.
          </p>
          <Link
            href="/dashboard/properties"
            className="mt-6 inline-block rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            Vai alle proprietà
          </Link>
        </section>
      ) : (
        <>
          {/* Stats bar */}
          <section className="grid gap-4 md:grid-cols-3">
            <MetricCard label="Cicli attivi" value={String(activeCount)} helper="Prenotazioni in corso nel flusso" />
            <MetricCard label="Attenzione richiesta" value={String(needsAttentionCount)} helper="Cicli con azione pendente o errore" accent="text-amber-600" />
            <MetricCard label="Archiviati" value={String(archivedCount)} helper="Prenotazioni completate" accent="text-emerald-600" />
          </section>

          {/* Lifecycle cards */}
          <section className="grid gap-6 xl:grid-cols-2">
            {lifecycles.map((lc) => {
              const booking = bookingMap.get(lc.bookingId);
              const currentIdx = LIFECYCLE_STATES.indexOf(lc.state as typeof LIFECYCLE_STATES[number]);
              const effectiveIdx = currentIdx >= 0 ? currentIdx : 0;
              const nextTransitions = getNextTransitions(lc.state as typeof LIFECYCLE_STATES[number]);

              return (
                <article key={lc.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-slate-500">
                        {booking?.property?.name ?? "Proprietà"}
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-slate-900">
                        {booking?.guestName ?? "Prenotazione"}
                      </h3>
                      {booking && (
                        <p className="mt-0.5 text-xs text-slate-400">
                          {booking.startDate} → {booking.endDate} · {booking.channel}
                        </p>
                      )}
                    </div>
                    <StatusBadge
                      label={lc.automationMode === "auto" ? "Automatico" : "Suggerisci"}
                      variant={getAutomationVariant(lc.automationMode)}
                      dot
                    />
                  </div>

                  {lc.errorState && (
                    <div className="mt-3 rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">
                      ⚠️ {lc.errorState}
                    </div>
                  )}

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Progresso</span>
                      <span>{Math.round((effectiveIdx / (LIFECYCLE_STATES.length - 1)) * 100)}%</span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                      <div
                        className="h-2 rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${(effectiveIdx / (LIFECYCLE_STATES.length - 1)) * 100}%` }}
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

                  {lc.events.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-medium text-slate-500">Cronologia eventi</p>
                      <div className="mt-2 space-y-2">
                        {lc.events.map((event) => (
                          <div key={event.id} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2 text-sm">
                            <StatusBadge label={event.status} variant={getEventVariant(event.status)} dot />
                            <span className="text-slate-600">{event.fromState} → {event.toState}</span>
                            <span className="ml-auto text-xs text-slate-400">
                              {event.trigger} · {formatEventDate(event.executedAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}

function MetricCard({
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
