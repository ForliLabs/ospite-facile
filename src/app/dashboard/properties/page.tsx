import Link from "next/link";
import { formatCurrency, properties, type PropertyStatus } from "@/lib/data";

const statusClasses: Record<PropertyStatus, string> = {
  occupato: "bg-rose-50 text-rose-700 ring-1 ring-rose-100",
  libero: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
  pulizia: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
};

export default function PropertiesPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Proprietà</h1>
        <p className="mt-2 text-sm text-slate-500">
          Portfolio attivo in area Forlì con visibilità immediata su stato, tariffa e prossimo ospite.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {properties.map((property) => (
          <article
            key={property.id}
            className="flex h-full flex-col rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
                  {property.city}, {property.province}
                </p>
                <h2 className="mt-2 text-xl font-semibold text-slate-900">{property.name}</h2>
                <p className="mt-2 text-sm text-slate-500">{property.address}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClasses[property.status]}`}>
                {property.status}
              </span>
            </div>

            <dl className="mt-6 grid gap-4 text-sm text-slate-600">
              <div className="rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">Prossimo ospite</dt>
                <dd className="mt-1 font-medium text-slate-900">{property.nextGuest}</dd>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <dt className="text-xs uppercase tracking-wide text-slate-400">Tariffa notte</dt>
                <dd className="mt-1 font-medium text-slate-900">{formatCurrency(property.nightlyRate)}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap gap-2">
              {property.channels.map((channel) => (
                <span
                  key={channel.name}
                  className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
                >
                  {channel.name}
                </span>
              ))}
            </div>

            <Link
              href={`/dashboard/properties/${property.id}`}
              className="mt-8 inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Vai al dettaglio
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
