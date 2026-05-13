import { generateDateRange, getChannelColor, getCurrentWeekRange } from "@/lib/calendar-command";
import { bookings, properties, getPropertyName } from "@/lib/data";
import { SampleDataBanner } from "@/components/sample-data-banner";

const weekRange = getCurrentWeekRange();
const dates = generateDateRange(weekRange.start, 14);

// Build calendar entries from existing booking data
const calendarEntries = bookings.map((b) => ({
  id: b.id,
  propertyId: b.propertyId,
  propertyName: getPropertyName(b.propertyId),
  type: "booking" as const,
  title: b.guestName,
  startDate: b.startDate,
  endDate: b.endDate,
  channel: b.channel,
  color: getChannelColor(b.channel),
}));

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  const days = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];
  return `${days[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
}

export default function CalendarCenterPage() {
  return (
    <div className="space-y-8">
      <SampleDataBanner />
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Calendario Command Center</h1>
        <p className="mt-2 text-sm text-slate-500">
          Vista unificata multi-proprietà con prenotazioni, pulizie, blocchi e disponibilità.
        </p>
      </div>

      {/* Legend */}
      <section className="flex flex-wrap gap-4 rounded-3xl border border-indigo-100 bg-white p-4 shadow-sm">
        {["Airbnb", "Booking.com", "Sito diretto"].map((ch) => (
          <div key={ch} className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: getChannelColor(ch) }} />
            <span className="text-slate-600">{ch}</span>
          </div>
        ))}
        <div className="flex items-center gap-2 text-sm">
          <span className="h-3 w-3 rounded-full bg-purple-500" />
          <span className="text-slate-600">Pulizia</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="h-3 w-3 rounded-full bg-red-500" />
          <span className="text-slate-600">Bloccato</span>
        </div>
      </section>

      {/* Calendar Grid */}
      <section className="rounded-3xl border border-indigo-100 bg-white shadow-sm overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700 w-40">Proprietà</th>
              {dates.map((date) => (
                <th key={date} className="px-1 py-3 text-center text-xs font-medium text-slate-500 min-w-[70px]">
                  {formatDateShort(date)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {properties.map((property) => {
              const propertyEntries = calendarEntries.filter((e) => e.propertyId === property.id);

              return (
                <tr key={property.id}>
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-slate-900">{property.name}</p>
                    <p className="text-xs text-slate-400">{property.city}</p>
                  </td>
                  {dates.map((date) => {
                    const entry = propertyEntries.find(
                      (e) => e.startDate <= date && e.endDate > date
                    );

                    return (
                      <td key={date} className="px-1 py-3 text-center">
                        {entry ? (
                          <div
                            className="mx-auto h-6 w-full max-w-[60px] rounded-md text-[10px] font-medium text-white flex items-center justify-center truncate"
                            style={{ backgroundColor: entry.color }}
                            title={`${entry.title} (${entry.channel})`}
                          >
                            {entry.title.split(" ")[0]}
                          </div>
                        ) : (
                          <div className="mx-auto h-6 w-full max-w-[60px] rounded-md bg-emerald-50 text-[10px] text-emerald-600 flex items-center justify-center">
                            ✓
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Availability Search */}
      <section className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Ricerca disponibilità</h2>
          <p className="mt-1 text-sm text-slate-500">Cerca proprietà libere per un periodo specifico</p>
          <div className="mt-4 space-y-4">
            {properties.map((p) => {
              const hasBooking = calendarEntries.some((e) => e.propertyId === p.id);
              return (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.city}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${hasBooking ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                    {hasBooking ? "Occupato" : "Disponibile"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Azioni rapide</h2>
          <div className="mt-4 space-y-3">
            <div className="rounded-2xl bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">📅 Blocco date multiplo</h3>
              <p className="mt-1 text-xs text-slate-500">Blocca tutte le proprietà per un periodo (es. festività)</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">🔄 Spostamento prenotazione</h3>
              <p className="mt-1 text-xs text-slate-500">Sposta un ospite in un&apos;altra proprietà disponibile</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-slate-900">🧹 Gap detection</h3>
              <p className="mt-1 text-xs text-slate-500">Identifica periodi vuoti tra prenotazioni per ottimizzare</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
