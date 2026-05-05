"use client";

import Link from "next/link";
import { DataTable, StatusBadge, type Column } from "@/components/ui";
import { formatCurrency, properties, type PropertyStatus } from "@/lib/data";

type PropertyRow = Record<string, unknown> & {
  id: string;
  name: string;
  location: string;
  address: string;
  status: PropertyStatus;
  statusLabel: string;
  nextGuest: string;
  nightlyRate: number;
  nightlyRateLabel: string;
  channels: string[];
  channelsLabel: string;
  detailHref: string;
};

const propertyStatusLabels: Record<PropertyStatus, string> = {
  occupato: "Occupato",
  libero: "Libero",
  pulizia: "In pulizia",
};

const propertyStatusVariants: Record<PropertyStatus, "primary" | "success" | "warning"> = {
  occupato: "primary",
  libero: "success",
  pulizia: "warning",
};

const columns: Column<PropertyRow>[] = [
  {
    key: "name",
    header: "Proprietà",
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-semibold text-slate-900">{row.name}</p>
        <p className="mt-1 text-xs text-slate-500">{row.address}</p>
      </div>
    ),
  },
  {
    key: "location",
    header: "Località",
    sortable: true,
  },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={propertyStatusVariants[row.status]} dot />,
  },
  {
    key: "nextGuest",
    header: "Prossimo ospite",
    sortable: true,
  },
  {
    key: "nightlyRate",
    header: "Tariffa notte",
    sortable: true,
    render: (row) => <span className="font-medium text-slate-900">{row.nightlyRateLabel}</span>,
  },
  {
    key: "channelsLabel",
    header: "Canali",
    render: (row) => (
      <div className="flex flex-wrap gap-2">
        {row.channels.map((channel) => (
          <span key={channel} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
            {channel}
          </span>
        ))}
      </div>
    ),
  },
  {
    key: "detailHref",
    header: "Azione",
    className: "whitespace-nowrap",
    render: (row) => (
      <Link href={row.detailHref} className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-800">
        Vai al dettaglio →
      </Link>
    ),
  },
];

export default function PropertiesPage() {
  const rows: PropertyRow[] = properties.map((property) => ({
    id: property.id,
    name: property.name,
    location: `${property.city}, ${property.province}`,
    address: property.address,
    status: property.status,
    statusLabel: propertyStatusLabels[property.status],
    nextGuest: property.nextGuest,
    nightlyRate: property.nightlyRate,
    nightlyRateLabel: formatCurrency(property.nightlyRate),
    channels: property.channels.map((channel) => channel.name),
    channelsLabel: property.channels.map((channel) => channel.name).join(", "),
    detailHref: `/dashboard/properties/${property.id}`,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Proprietà</h1>
        <p className="mt-2 text-sm text-slate-500">
          Portfolio attivo in area Forlì con visibilità immediata su stato, tariffa e prossimo ospite.
        </p>
      </div>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Portfolio proprietà</h2>
        <p className="mt-1 text-sm text-slate-500">Vista unificata di performance operative e disponibilità.</p>
        <div className="mt-4">
          <DataTable<PropertyRow>
            columns={columns}
            data={rows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca proprietà, località o canali..."
          />
        </div>
      </section>
    </div>
  );
}
