import Link from "next/link";
import { StatCard } from "@/components/dashboard";
import { requireAuth } from "@/lib/auth";
import { getDashboardPageData } from "@/lib/live-data";
import type { TodayAgendaItem } from "@/lib/live-data";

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

const agendaTypeConfig: Record<TodayAgendaItem["type"], { label: string; bg: string; badge: string }> = {
  check_in: { label: "Check-in", bg: "bg-indigo-50/70", badge: "bg-indigo-100 text-indigo-700" },
  check_out: { label: "Check-out", bg: "bg-purple-50/70", badge: "bg-purple-100 text-purple-700" },
  cleaning: { label: "Pulizia", bg: "bg-amber-50/70", badge: "bg-amber-100 text-amber-700" },
};

export default async function DashboardPage() {
  const session = await requireAuth();
  const { stats, upcomingCheckIns, upcomingCheckOuts, calendarOverview, todayAgenda, needsSetupGuidance } =
    await getDashboardPageData(session.userId);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Dashboard operativa property manager
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">
          Tutto sotto controllo, dalle prenotazioni alla normativa.
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Monitora i check-in di oggi, l&apos;occupazione delle proprietà e le attività operative del team in un unico pannello.
        </p>
      </section>

      {!needsSetupGuidance && (
        <section className="flex flex-wrap items-center gap-2" aria-label="Azioni rapide">
          <span className="mr-1 text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">Azioni rapide</span>
          {[
            { href: "/dashboard/bookings/new", label: "Nuova prenotazione", icon: "📝" },
            { href: "/dashboard/properties/new", label: "Aggiungi proprietà", icon: "🏠" },
            { href: "/dashboard/cleaning", label: "Pulizie", icon: "🧹" },
            { href: "/dashboard/compliance", label: "Compliance", icon: "✅" },
            { href: "/dashboard/communications", label: "Messaggi", icon: "💬" },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <span>{action.icon}</span>
              {action.label}
            </Link>
          ))}
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Proprietà attive"
            value={String(stats.activeProperties)}
            change="Portafoglio completo su Forlì e Bertinoro"
            trend="up"
          />
          <StatCard
            label="Check-in oggi"
            value={String(stats.checkInsToday)}
            change="Arrivi monitorati in tempo reale"
            trend="neutral"
          />
          <StatCard
            label="Tasso occupazione"
            value={`${stats.occupancyAverage}%`}
            change="Media ultimi 30 giorni"
            trend="up"
          />
          <StatCard
            label="Ricavi mese"
            value={formatCurrency(stats.revenueMonth)}
            change="Trend stabile rispetto al mese scorso"
            trend="up"
          />
        </div>

        <aside className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
          {needsSetupGuidance ? (
            <>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Configurazione</p>
              <h2 className="mt-3 text-lg font-semibold text-slate-900">Configura il tuo spazio operativo</h2>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <div className="rounded-2xl bg-emerald-50/70 p-4">
                  <p className="font-medium text-slate-900">1. Completa onboarding</p>
                  <p className="mt-1">Imposta proprietà, fiscalità e checklist normativa iniziale.</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="font-medium text-slate-900">2. Collega i canali</p>
                  <p className="mt-1">Sincronizza iCal e attiva booking site e notifiche operative.</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="font-medium text-slate-900">3. Verifica arrivi e pulizie</p>
                  <p className="mt-1">Controlla check-in imminenti e task del team prima del primo soggiorno.</p>
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <Link href="/onboarding" className="rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700">
                  Apri onboarding
                </Link>
                <Link href="/dashboard/calendar-center" className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                  Vedi calendario
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Agenda di oggi</p>
              <h2 className="mt-3 text-lg font-semibold text-slate-900">
                {todayAgenda.length > 0
                  ? `${todayAgenda.length} attività in programma`
                  : "Nessuna attività per oggi"}
              </h2>
              <div className="mt-4 space-y-2 text-sm text-slate-600">
                {todayAgenda.length > 0 ? (
                  todayAgenda.slice(0, 5).map((item) => {
                    const config = agendaTypeConfig[item.type];
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        className={`flex items-center gap-3 rounded-2xl ${config.bg} p-3 transition hover:ring-1 hover:ring-indigo-200`}
                      >
                        <span className={`shrink-0 rounded-xl px-2 py-1 text-[11px] font-semibold ${config.badge}`}>
                          {item.time}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-slate-900 truncate">{item.title}</p>
                          <p className="text-xs text-slate-500 truncate">{item.subtitle}</p>
                        </div>
                        <span className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${config.badge}`}>
                          {config.label}
                        </span>
                      </Link>
                    );
                  })
                ) : (
                  <div className="rounded-2xl border border-dashed border-emerald-200 px-4 py-6 text-center">
                    <p className="text-sm font-medium text-slate-700">Giornata libera!</p>
                    <p className="mt-1 text-sm text-slate-500">Nessuna attività per oggi. Approfitta per aggiornare le tariffe o controllare le recensioni.</p>
                    <div className="mt-4 flex justify-center gap-3">
                      <Link href="/dashboard/pricing" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                        Gestisci tariffe
                      </Link>
                      <Link href="/dashboard/reviews" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                        Vedi recensioni
                      </Link>
                    </div>
                  </div>
                )}
                {todayAgenda.length > 5 && (
                  <p className="pt-1 text-center text-xs text-slate-400">
                    +{todayAgenda.length - 5} altre attività · <Link href="/dashboard/calendar-center" className="text-indigo-600 hover:underline">Vedi tutto</Link>
                  </p>
                )}
              </div>
              <div className="mt-4">
                <Link href="/dashboard/calendar-center" className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                  Vedi calendario
                </Link>
              </div>
            </>
          )}
        </aside>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Check-in imminenti</h2>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{upcomingCheckIns.length}</span>
          </div>
          <div className="mt-4 space-y-3">
            {upcomingCheckIns.length ? upcomingCheckIns.map((booking) => (
              <div
                key={booking.id}
                className="flex items-center justify-between rounded-2xl bg-indigo-50/70 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-slate-900">{booking.guestName}</p>
                  <p className="text-sm text-slate-500">{booking.propertyName}</p>
                </div>
                <div className="text-right text-sm text-slate-600">
                  <p>{formatDate(booking.startDate)}</p>
                  <p>{booking.checkInTime}</p>
                </div>
              </div>
            )) : (
              <div className="rounded-2xl border border-dashed border-indigo-200 px-4 py-6 text-center">
                <p className="text-sm font-medium text-slate-700">Nessun check-in imminente</p>
                <p className="mt-1 text-sm text-slate-500">Crea la tua prima prenotazione o collega un canale per sincronizzare gli arrivi.</p>
                <div className="mt-4 flex justify-center gap-3">
                  <Link href="/dashboard/bookings" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700">
                    Aggiungi prenotazione
                  </Link>
                  <Link href="/dashboard/channels" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                    Collega canale
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Check-out imminenti</h2>
            <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">{upcomingCheckOuts.length}</span>
          </div>
          <div className="mt-4 space-y-3">
            {upcomingCheckOuts.length ? upcomingCheckOuts.map((booking) => (
              <div
                key={booking.id}
                className="flex items-center justify-between rounded-2xl bg-purple-50/70 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-slate-900">{booking.guestName}</p>
                  <p className="text-sm text-slate-500">{booking.propertyName}</p>
                </div>
                <div className="text-right text-sm text-slate-600">
                  <p>{formatDate(booking.endDate)}</p>
                  <p>{booking.checkoutTime}</p>
                </div>
              </div>
            )) : (
              <div className="rounded-2xl border border-dashed border-purple-200 px-4 py-6 text-center">
                <p className="text-sm font-medium text-slate-700">Nessun check-out imminente</p>
                <p className="mt-1 text-sm text-slate-500">Le uscite appariranno qui appena il calendario sarà popolato con soggiorni attivi.</p>
                <div className="mt-4">
                  <Link href="/dashboard/calendar-center" className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                    Vedi calendario
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Panoramica calendario</h2>
            <p className="text-sm text-slate-500">
              Occupato/libero sui prossimi 10 giorni per le proprietà gestite.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-indigo-500" /> Occupato
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-400" /> Libero
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-4 overflow-x-auto">
          {calendarOverview.map((row) => (
            <div key={row.propertyId} className="min-w-[760px] rounded-2xl border border-slate-100 p-4">
              <div className="grid grid-cols-[220px_repeat(10,minmax(0,1fr))] gap-2 text-xs font-medium text-slate-500">
                <div className="text-sm font-semibold text-slate-900">{row.propertyName}</div>
                {row.days.map((day) => (
                  <div key={`${row.propertyId}-${day.label}`} className="text-center">
                    {day.label}
                  </div>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-[220px_repeat(10,minmax(0,1fr))] gap-2 text-xs">
                <div className="rounded-xl bg-slate-50 px-3 py-2 text-slate-500">
                  Disponibilità e soggiorni pianificati
                </div>
                {row.days.map((day) => (
                  <div
                    key={`${row.propertyId}-${day.label}-status`}
                    className={`rounded-xl px-2 py-3 text-center font-semibold ${
                      day.occupied
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                    title={day.guestName ?? "Libero"}
                  >
                    {day.occupied ? "Occupato" : "Libero"}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
