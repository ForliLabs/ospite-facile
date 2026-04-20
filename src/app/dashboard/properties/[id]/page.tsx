import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatCurrency,
  formatDate,
  getBookingsByPropertyId,
  getCalendarOverview,
  getComplianceByPropertyId,
  getPropertyById,
} from "@/lib/data";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const property = getPropertyById(id);

  if (!property) {
    notFound();
  }

  const propertyBookings = getBookingsByPropertyId(property.id);
  const compliance = getComplianceByPropertyId(property.id);
  const availability = getCalendarOverview().find((entry) => entry.propertyId === property.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3">
        <Link href="/dashboard/properties" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          ← Torna alle proprietà
        </Link>
        <div className="flex flex-col gap-4 rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
              {property.city}, {property.province}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">{property.name}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{property.description}</p>
            <p className="mt-4 text-sm text-slate-500">{property.address}</p>
          </div>
          <div className="rounded-2xl bg-indigo-50 px-5 py-4 text-sm text-indigo-700">
            <p className="font-semibold">Tariffa notte</p>
            <p className="mt-1 text-2xl font-bold">{formatCurrency(property.nightlyRate)}</p>
          </div>
        </div>
      </div>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Foto proprietà</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {property.photos.map((photo) => (
              <div
                key={photo}
                className="flex aspect-[4/3] items-end rounded-2xl bg-gradient-to-br from-indigo-100 via-white to-purple-100 p-4 text-sm font-medium text-slate-700"
              >
                {photo}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Canali attivi</h2>
          <div className="mt-4 space-y-3">
            {property.channels.map((channel) => (
              <div
                key={channel.name}
                className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm"
              >
                <span className="font-medium text-slate-900">{channel.name}</span>
                <span className="font-semibold text-emerald-600">✓</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Calendario con prenotazioni</h2>
          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[720px] space-y-4">
              <div className="grid grid-cols-10 gap-2 text-center text-xs font-medium text-slate-500">
                {availability?.days.map((day) => (
                  <div key={day.label}>{day.label}</div>
                ))}
              </div>
              <div className="grid grid-cols-10 gap-2">
                {availability?.days.map((day) => (
                  <div
                    key={`${day.label}-${property.id}`}
                    className={`rounded-2xl px-2 py-4 text-center text-xs font-semibold ${
                      day.occupied
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    <div>{day.occupied ? "Occupato" : "Libero"}</div>
                    {day.guestName && <div className="mt-1 font-normal">{day.guestName}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {propertyBookings.map((booking) => (
              <div key={booking.id} className="rounded-2xl border border-slate-100 p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-slate-900">{booking.guestName}</p>
                    <p className="text-sm text-slate-500">
                      {formatDate(booking.startDate)} → {formatDate(booking.endDate)} · {booking.channel}
                    </p>
                  </div>
                  <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                    {booking.checkInStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Impostazioni prezzo</h2>
            <dl className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <dt>Tariffa base</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(property.pricing.baseRate)}</dd>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <dt>Tariffa weekend</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(property.pricing.weekendRate)}</dd>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <dt>Soggiorno minimo</dt>
                <dd className="font-semibold text-slate-900">{property.pricing.minNights} notti</dd>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <dt>Fee pulizia</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(property.pricing.cleaningFee)}</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-2xl bg-indigo-50 px-4 py-3 text-sm text-indigo-700">
              Strategia smart pricing: {property.pricing.smartPricing}
            </p>
          </section>

          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Compliance checklist</h2>
            <div className="mt-4 space-y-3">
              {property.complianceChecklist.map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                  <span className="text-slate-700">{item.label}</span>
                  <span className={item.completed ? "font-semibold text-emerald-600" : "font-semibold text-amber-600"}>
                    {item.completed ? "✓ OK" : "Da completare"}
                  </span>
                </div>
              ))}
            </div>
            {compliance && (
              <div className="mt-4 rounded-2xl bg-purple-50 px-4 py-4 text-sm text-purple-700">
                <p className="font-semibold">CIN {compliance.cinCode}</p>
                <p className="mt-1">ISTAT: {compliance.istatStatus} · Tassa di soggiorno da versare: {formatCurrency(compliance.tassaDiSoggiornoDaVersare)}</p>
              </div>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
