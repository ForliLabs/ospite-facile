import { bookings, formatDate, getPropertyName } from "@/lib/data";

const currentGuests = bookings.filter(
  (booking) => booking.startDate <= "2026-05-15" && booking.endDate >= "2026-05-13"
);
const upcomingGuests = bookings.filter((booking) => booking.startDate > "2026-05-15");

export default function GuestsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Gestione ospiti</h1>
        <p className="mt-2 text-sm text-slate-500">
          Stato documenti, check-in e comunicazioni centralizzate per gli arrivi in corso e futuri.
        </p>
      </div>

      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Ospiti attuali</h2>
          <div className="mt-4 space-y-4">
            {currentGuests.map((guest) => (
              <article key={guest.id} className="rounded-2xl border border-slate-100 p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">{guest.guestName}</h3>
                    <p className="text-sm text-slate-500">{getPropertyName(guest.propertyId)}</p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    {guest.checkInStatus}
                  </span>
                </div>
                <dl className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-400">Date</dt>
                    <dd>{formatDate(guest.startDate)} → {formatDate(guest.endDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Canale</dt>
                    <dd>{guest.channel}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Documenti</dt>
                    <dd>{guest.documents}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Alloggiati Web</dt>
                    <dd>{guest.alloggiatiStatus}</dd>
                  </div>
                </dl>
                <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-900">Registro comunicazioni</p>
                  <div className="mt-3 space-y-3">
                    {guest.communicationLog.map((entry) => (
                      <div key={`${guest.id}-${entry.timestamp}`} className="text-sm text-slate-600">
                        <p className="font-medium text-slate-800">{entry.timestamp}</p>
                        <p>{entry.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Prossimi arrivi</h2>
          <div className="mt-4 space-y-4">
            {upcomingGuests.map((guest) => (
              <article key={guest.id} className="rounded-2xl border border-slate-100 p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">{guest.guestName}</h3>
                    <p className="text-sm text-slate-500">{getPropertyName(guest.propertyId)}</p>
                  </div>
                  <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                    {guest.channel}
                  </span>
                </div>
                <dl className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-400">Date</dt>
                    <dd>{formatDate(guest.startDate)} → {formatDate(guest.endDate)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Check-in</dt>
                    <dd>{guest.checkInTime}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Stato ospite</dt>
                    <dd>{guest.checkInStatus}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Documenti</dt>
                    <dd>{guest.documents}</dd>
                  </div>
                </dl>
                <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  <p className="font-medium text-slate-900">Ultima comunicazione</p>
                  <p className="mt-2">{guest.communicationLog[guest.communicationLog.length - 1]?.note}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
