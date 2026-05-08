import Link from "next/link";
import { StatCard } from "@/components/dashboard";
import {
  formatCurrency,
  formatDate,
  getCalendarOverview,
  getDashboardStats,
  getPropertyName,
  getUpcomingCheckIns,
  getUpcomingCheckOuts,
} from "@/lib/data";

export default function DashboardPage() {
  const stats = getDashboardStats();
  const upcomingCheckIns = getUpcomingCheckIns();
  const upcomingCheckOuts = getUpcomingCheckOuts();
  const calendarOverview = getCalendarOverview();
  const needsSetupGuidance = stats.activeProperties === 0 || (!upcomingCheckIns.length && !upcomingCheckOuts.length);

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
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">Prossime azioni</p>
          <h2 className="mt-3 text-lg font-semibold text-slate-900">
            {needsSetupGuidance ? "Configura il tuo spazio operativo" : "Non perdere i prossimi passaggi"}
          </h2>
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
                  <p className="text-sm text-slate-500">{getPropertyName(booking.propertyId)}</p>
                </div>
                <div className="text-right text-sm text-slate-600">
                  <p>{formatDate(booking.startDate)}</p>
                  <p>{booking.checkInTime}</p>
                </div>
              </div>
            )) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                Nessun check-in imminente. Usa l&apos;onboarding per collegare i canali o creare la prima proprietà.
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
                  <p className="text-sm text-slate-500">{getPropertyName(booking.propertyId)}</p>
                </div>
                <div className="text-right text-sm text-slate-600">
                  <p>{formatDate(booking.endDate)}</p>
                  <p>{booking.checkoutTime}</p>
                </div>
              </div>
            )) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                Nessun check-out imminente. Le uscite appariranno qui appena il calendario sarà popolato.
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
