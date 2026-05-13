"use client";

import { DataTable, StatusBadge, type Column } from "@/components/ui";
import type { GuestsPageBooking, GuestsPageData } from "@/lib/live-data";

type CheckInStatus = "Confermato" | "Self check-in inviato" | "In attesa documenti";
type DocumentStatus = "Ricevuti" | "Da verificare" | "Mancanti";
type FilingStatus = "Inviato" | "Da inviare" | "Programmato";

type GuestRow = Record<string, unknown> & {
  id: string;
  guestName: string;
  propertyName: string;
  dateRange: string;
  checkInTime: string;
  checkInStatus: CheckInStatus;
  documents: DocumentStatus;
  alloggiatiStatus: FilingStatus;
  channel: string;
  communicationSummary: string;
  communicationLog: { timestamp: string; note: string }[];
};

const checkInStatusVariants: Record<CheckInStatus, "success" | "info" | "warning"> = {
  Confermato: "success",
  "Self check-in inviato": "info",
  "In attesa documenti": "warning",
};

const documentVariants: Record<DocumentStatus, "success" | "warning" | "error"> = {
  Ricevuti: "success",
  "Da verificare": "warning",
  Mancanti: "error",
};

const filingVariants: Record<FilingStatus, "success" | "warning" | "info"> = {
  Inviato: "success",
  "Da inviare": "warning",
  Programmato: "info",
};

const currentColumns: Column<GuestRow>[] = [
  {
    key: "guestName",
    header: "Ospite",
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-semibold text-slate-900">{row.guestName}</p>
        <p className="mt-1 text-xs text-slate-500">{row.propertyName}</p>
      </div>
    ),
  },
  {
    key: "dateRange",
    header: "Soggiorno",
    sortable: true,
  },
  {
    key: "checkInStatus",
    header: "Check-in",
    sortable: true,
    render: (row) => <StatusBadge label={row.checkInStatus} variant={checkInStatusVariants[row.checkInStatus]} dot />,
  },
  {
    key: "documents",
    header: "Documenti",
    sortable: true,
    render: (row) => <StatusBadge label={row.documents} variant={documentVariants[row.documents]} />,
  },
  {
    key: "alloggiatiStatus",
    header: "Alloggiati Web",
    sortable: true,
    render: (row) => <StatusBadge label={row.alloggiatiStatus} variant={filingVariants[row.alloggiatiStatus]} />,
  },
  {
    key: "communicationSummary",
    header: "Comunicazioni",
    render: (row) => (
      <div className="space-y-2">
        {row.communicationLog.map((entry) => (
          <div key={`${row.id}-${entry.timestamp}`}>
            <p className="text-xs font-semibold text-slate-700">{entry.timestamp}</p>
            <p className="text-xs text-slate-500">{entry.note}</p>
          </div>
        ))}
      </div>
    ),
  },
];

const upcomingColumns: Column<GuestRow>[] = [
  {
    key: "guestName",
    header: "Ospite",
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-semibold text-slate-900">{row.guestName}</p>
        <p className="mt-1 text-xs text-slate-500">{row.propertyName}</p>
      </div>
    ),
  },
  {
    key: "channel",
    header: "Canale",
    sortable: true,
    render: (row) => <StatusBadge label={row.channel} variant="primary" />,
  },
  {
    key: "dateRange",
    header: "Soggiorno",
    sortable: true,
  },
  {
    key: "checkInTime",
    header: "Check-in",
    sortable: true,
  },
  {
    key: "checkInStatus",
    header: "Stato ospite",
    sortable: true,
    render: (row) => <StatusBadge label={row.checkInStatus} variant={checkInStatusVariants[row.checkInStatus]} dot />,
  },
  {
    key: "documents",
    header: "Documenti",
    sortable: true,
    render: (row) => <StatusBadge label={row.documents} variant={documentVariants[row.documents]} />,
  },
  {
    key: "communicationSummary",
    header: "Ultima comunicazione",
    render: (row) => <p className="text-xs text-slate-500">{row.communicationSummary}</p>,
  },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

function toGuestRow(guest: GuestsPageBooking): GuestRow {
  return {
    id: guest.id,
    guestName: guest.guestName,
    propertyName: guest.propertyName,
    dateRange: `${formatDate(guest.startDate)} → ${formatDate(guest.endDate)}`,
    checkInTime: guest.checkInTime,
    checkInStatus: guest.checkInStatus as CheckInStatus,
    documents: guest.documents as DocumentStatus,
    alloggiatiStatus: guest.alloggiatiStatus as FilingStatus,
    channel: guest.channel,
    communicationSummary: guest.communicationLog.map((entry) => entry.note).join(" • ") || "—",
    communicationLog: guest.communicationLog,
  };
}

export function GuestsTables({
  currentGuests,
  upcomingGuests,
}: GuestsPageData) {
  const currentRows = currentGuests.map(toGuestRow);
  const upcomingRows = upcomingGuests.map((guest) => ({
    ...toGuestRow(guest),
    communicationSummary: guest.communicationLog[guest.communicationLog.length - 1]?.note ?? "—",
  }));

  return (
    <section className="grid gap-6 xl:grid-cols-2">
      <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Ospiti attuali</h2>
        <div className="mt-4">
          <DataTable<GuestRow>
            columns={currentColumns}
            data={currentRows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca ospiti attuali..."
          />
        </div>
      </div>

      <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Prossimi arrivi</h2>
        <div className="mt-4">
          <DataTable<GuestRow>
            columns={upcomingColumns}
            data={upcomingRows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca prossimi arrivi..."
          />
        </div>
      </div>
    </section>
  );
}
