import Link from "next/link";
import { DataTable, StatusBadge, type Column } from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type BookingStatus = "confermato" | "in_attesa" | "cancellato";

type BookingRow = Record<string, unknown> & {
  id: string;
  guestName: string;
  propertyName: string;
  propertyId: string;
  dates: string;
  channel: string;
  guests: number;
  totalAmountLabel: string;
  status: BookingStatus;
  statusLabel: string;
};

const statusVariants: Record<BookingStatus, "success" | "warning" | "error"> = {
  confermato: "success",
  in_attesa: "warning",
  cancellato: "error",
};

const columns: Column<BookingRow>[] = [
  {
    key: "guestName",
    header: "Ospite",
    sortable: true,
    render: (row) => (
      <div>
        <p className="font-semibold text-slate-900">{row.guestName}</p>
        <p className="mt-1 text-xs text-slate-500">{row.channel}</p>
      </div>
    ),
  },
  {
    key: "propertyName",
    header: "Proprietà",
    sortable: true,
    render: (row) => (
      <Link href={`/dashboard/properties/${row.propertyId}`} className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
        {row.propertyName}
      </Link>
    ),
  },
  {
    key: "dates",
    header: "Periodo",
    sortable: true,
  },
  {
    key: "guests",
    header: "Ospiti",
    sortable: true,
    className: "text-center",
  },
  {
    key: "totalAmountLabel",
    header: "Importo",
    sortable: true,
  },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={statusVariants[row.status]} dot />,
  },
  {
    key: "id",
    header: "Azioni",
    className: "whitespace-nowrap",
    render: (row) => (
      <Link
        href={`/dashboard/bookings/${row.id}/edit`}
        className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-800"
      >
        Modifica →
      </Link>
    ),
  },
];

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

function deriveStatus(booking: { startDate: string; endDate: string }): BookingStatus {
  const today = new Date().toISOString().slice(0, 10);
  if (booking.endDate < today) return "confermato";
  if (booking.startDate <= today) return "confermato";
  return "in_attesa";
}

export default async function BookingsPage() {
  const session = await requireAuth();

  const propertyIds = (
    await prisma.property.findMany({
      where: { userId: session.userId },
      select: { id: true },
    })
  ).map((p) => p.id);

  const bookings = propertyIds.length
    ? await prisma.booking.findMany({
        where: { propertyId: { in: propertyIds } },
        include: { property: { select: { id: true, name: true, city: true } } },
        orderBy: { startDate: "desc" },
      })
    : [];

  const today = new Date().toISOString().slice(0, 10);
  const activeCount = bookings.filter(
    (b) => b.startDate <= today && b.endDate >= today
  ).length;
  const upcomingCount = bookings.filter((b) => b.startDate > today).length;
  const totalRevenue = bookings.reduce((sum, b) => sum + b.totalAmount, 0);

  const rows: BookingRow[] = bookings.map((booking) => {
    const status = deriveStatus(booking);
    return {
      id: booking.id,
      guestName: booking.guestName,
      propertyName: booking.property.name,
      propertyId: booking.property.id,
      dates: `${formatDate(booking.startDate)} → ${formatDate(booking.endDate)}`,
      channel: booking.channel,
      guests: booking.guests,
      totalAmountLabel: formatCurrency(booking.totalAmount),
      status,
      statusLabel: status === "confermato" ? "Confermato" : status === "in_attesa" ? "In arrivo" : "Cancellato",
    };
  });

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Prenotazioni" }]} />
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Gestione prenotazioni
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Prenotazioni</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Panoramica completa di tutte le prenotazioni del portfolio. Crea, modifica e gestisci ogni soggiorno.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Totale prenotazioni" value={String(bookings.length)} helper="Tutte le prenotazioni registrate" />
        <MetricCard label="In corso" value={String(activeCount)} helper="Soggiorni attualmente attivi" accent="text-emerald-600" />
        <MetricCard label="In arrivo" value={String(upcomingCount)} helper="Prenotazioni future confermate" accent="text-indigo-600" />
        <MetricCard label="Revenue totale" value={formatCurrency(totalRevenue)} helper="Somma importi prenotazioni" accent="text-amber-600" />
      </section>

      <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Elenco prenotazioni</h2>
            <p className="text-sm text-slate-500">Cerca per ospite, proprietà o canale.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {rows.length} record
            </span>
            <Link
              href="/dashboard/bookings/new"
              className="rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              + Nuova prenotazione
            </Link>
          </div>
        </div>
        <div className="mt-4">
          <DataTable<BookingRow>
            columns={columns}
            data={rows}
            rowKey={(row) => row.id}
            searchable
            searchPlaceholder="Cerca ospite, proprietà o canale..."
            emptyMessage="Nessuna prenotazione trovata. Crea la prima prenotazione per iniziare."
          />
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  helper,
  accent = "text-slate-950",
}: {
  label: string;
  value: string;
  helper: string;
  accent?: string;
}) {
  return (
    <article className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${accent}`}>{value}</p>
      <p className="mt-2 text-sm text-slate-500">{helper}</p>
    </article>
  );
}
