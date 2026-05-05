"use client";

import { DataTable, StatusBadge, type Column } from "@/components/ui";
import {
  cleaners,
  getCleaningSchedule,
  getPropertyName,
  properties,
  type PropertyStatus,
} from "@/lib/data";

type CleaningRow = Record<string, unknown> & {
  id: string;
  propertyName: string;
  propertyStatus: PropertyStatus;
  propertyStatusLabel: string;
  checkoutTime: string;
  cleanerName: string;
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

const cleaningColumns: Column<CleaningRow>[] = [
  {
    key: "propertyName",
    header: "Proprietà",
    sortable: true,
  },
  {
    key: "propertyStatusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.propertyStatusLabel} variant={propertyStatusVariants[row.propertyStatus]} dot />,
  },
  {
    key: "checkoutTime",
    header: "Checkout",
    sortable: true,
  },
  {
    key: "cleanerName",
    header: "Cleaner assegnato",
    sortable: true,
  },
];

export default function CleaningPage() {
  const schedule = getCleaningSchedule();
  const rows: CleaningRow[] = schedule.map((item) => {
    const cleaner = cleaners.find((entry) => entry.id === item.cleanerId);
    const property = properties.find((entry) => entry.id === item.propertyId);

    return {
      id: item.id,
      propertyName: getPropertyName(item.propertyId),
      propertyStatus: property?.status ?? "libero",
      propertyStatusLabel: propertyStatusLabels[property?.status ?? "libero"],
      checkoutTime: item.checkoutTime,
      cleanerName: cleaner?.name ?? "Da assegnare",
    };
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Pianificazione pulizie</h1>
        <p className="mt-2 text-sm text-slate-500">
          Turni di oggi, checklist per proprietà e contatti delle risorse operative.
        </p>
      </div>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Pulizie di oggi</h2>
        <div className="mt-4">
          <DataTable<CleaningRow>
            columns={cleaningColumns}
            data={rows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca proprietà o cleaner..."
          />
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Cleaning checklist per proprietà</h2>
          <div className="mt-4 space-y-4">
            {schedule.map((item) => (
              <div key={`${item.id}-checklist`} className="rounded-2xl border border-slate-100 p-4">
                <p className="font-medium text-slate-900">{getPropertyName(item.propertyId)}</p>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  {item.checklist.map((task) => (
                    <li key={task} className="rounded-xl bg-slate-50 px-3 py-2">
                      {task}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Contatti cleaner</h2>
            <div className="mt-4 space-y-3">
              {cleaners.map((cleaner) => (
                <div key={cleaner.id} className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  <p className="font-medium text-slate-900">{cleaner.name}</p>
                  <p className="mt-2">{cleaner.phone}</p>
                  <p>{cleaner.email}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-purple-600 to-indigo-600 p-6 text-white shadow-lg shadow-indigo-200">
            <h2 className="text-lg font-semibold">Copertura del team</h2>
            <div className="mt-4 space-y-3 text-sm text-indigo-50">
              {properties.map((property) => (
                <p key={property.id}>
                  {property.name}: {cleaners.find((cleaner) => cleaner.assignments.includes(property.name))?.name}
                </p>
              ))}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
