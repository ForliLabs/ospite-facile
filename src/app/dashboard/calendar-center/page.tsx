import Link from "next/link";
import { StatusBadge } from "@/components/ui";
import { generateDateRange, getChannelColor, getCurrentWeekRange } from "@/lib/calendar-command";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  const days = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];
  return `${days[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default async function CalendarCenterPage() {
  const session = await requireAuth();

  const weekRange = getCurrentWeekRange();
  const dates = generateDateRange(weekRange.start, 14);

  const properties = await prisma.property.findMany({
    where: { userId: session.userId },
    include: {
      bookings: {
        orderBy: { startDate: "asc" },
      },
      cleaningTasks: {
        where: { status: { not: "completed" } },
        orderBy: { scheduledAt: "asc" },
        take: 50,
      },
    },
    orderBy: { name: "asc" },
  });

  const propertyIds = properties.map((p) => p.id);
  const calendarBlocks = propertyIds.length
    ? await prisma.calendarBlock.findMany({
        where: { propertyId: { in: propertyIds } },
      })
    : [];

  type CalEntry = {
    id: string;
    propertyId: string;
    type: "booking" | "cleaning" | "block";
    title: string;
    startDate: string;
    endDate: string;
    channel?: string;
    color: string;
  };

  const calendarEntries: CalEntry[] = [];

  for (const property of properties) {
    for (const b of property.bookings) {
      calendarEntries.push({
        id: b.id,
        propertyId: property.id,
        type: "booking",
        title: b.guestName,
        startDate: b.startDate,
        endDate: b.endDate,
        channel: b.channel,
        color: getChannelColor(b.channel),
      });
    }
    for (const c of property.cleaningTasks) {
      const dateStr = c.scheduledAt
        ? c.scheduledAt.toISOString().slice(0, 10)
        : new Date().toISOString().slice(0, 10);
      calendarEntries.push({
        id: c.id,
        propertyId: property.id,
        type: "cleaning",
        title: "Pulizia",
        startDate: dateStr,
        endDate: dateStr,
        color: "#8b5cf6",
      });
    }
  }
  for (const bl of calendarBlocks) {
    calendarEntries.push({
      id: bl.id,
      propertyId: bl.propertyId,
      type: "block",
      title: bl.reason || "Bloccato",
      startDate: bl.startDate,
      endDate: bl.endDate,
      color: "#ef4444",
    });
  }

  const isEmpty = properties.length === 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Calendario Command Center</h1>
        <p className="mt-2 text-sm text-slate-500">
          Vista unificata multi-proprietà con prenotazioni, pulizie, blocchi e disponibilità.
        </p>
      </div>

      {isEmpty ? (
        <section className="rounded-3xl border border-dashed border-indigo-200 bg-indigo-50 p-10 text-center">
          <span className="text-4xl">📅</span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">Calendario ancora vuoto</h2>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            Aggiungi la tua prima proprietà e le relative prenotazioni per visualizzare il calendario operativo.
          </p>
          <Link
            href="/dashboard/properties"
            className="mt-6 inline-block rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            Crea la prima proprietà
          </Link>
        </section>
      ) : (
        <>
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
          <section className="rounded-3xl border border-indigo-100 bg-white shadow-sm overflow-x-auto" role="region" aria-label="Calendario disponibilità proprietà">
            <table className="w-full min-w-[800px]" aria-label="Griglia calendario multi-proprietà">
              <thead>
                <tr className="border-b border-slate-100">
                  <th scope="col" className="px-4 py-3 text-left text-sm font-semibold text-slate-700 w-40">Proprietà</th>
                  {dates.map((date) => (
                    <th key={date} scope="col" className="px-1 py-3 text-center text-xs font-medium text-slate-500 min-w-[70px]">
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
                        <Link href={`/dashboard/properties/${property.id}`} className="hover:text-indigo-600 transition">
                          <p className="text-sm font-medium text-slate-900">{property.name}</p>
                          <p className="text-xs text-slate-400">{property.city}</p>
                        </Link>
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
                                title={`${entry.title}${entry.channel ? ` (${entry.channel})` : ""}`}
                              >
                                {entry.title.split(" ")[0]}
                              </div>
                            ) : (
                              <div className="mx-auto h-6 w-full max-w-[60px] rounded-md bg-emerald-50 text-[10px] text-emerald-600 flex items-center justify-center" aria-label="Disponibile">
                                <span aria-hidden="true">✓</span>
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

          {/* Availability Search + Quick Actions */}
          <section className="grid gap-6 xl:grid-cols-2">
            <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Ricerca disponibilità</h2>
              <p className="mt-1 text-sm text-slate-500">Proprietà e stato occupazione corrente</p>
              <div className="mt-4 space-y-4">
                {properties.map((p) => {
                  const today = new Date().toISOString().slice(0, 10);
                  const hasActiveBooking = p.bookings.some(
                    (b) => b.startDate <= today && b.endDate > today
                  );
                  const upcomingCount = p.bookings.filter((b) => b.startDate > today).length;

                  return (
                    <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">
                          {p.city} · {formatCurrency(p.nightlyRate)}/notte
                          {upcomingCount > 0 && ` · ${upcomingCount} prenotaz. future`}
                        </p>
                      </div>
                      <StatusBadge
                        label={hasActiveBooking ? "Occupato" : "Disponibile"}
                        variant={hasActiveBooking ? "warning" : "success"}
                        dot
                      />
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
        </>
      )}
    </div>
  );
}
