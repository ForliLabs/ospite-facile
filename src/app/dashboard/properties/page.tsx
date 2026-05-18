import Link from "next/link";
import { DataTable, StatusBadge, type Column } from "@/components/ui";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type PropertyStatus = "occupato" | "libero" | "pulizia";

type PropertyRow = Record<string, unknown> & {
  id: string;
  name: string;
  location: string;
  address: string;
  status: PropertyStatus;
  statusLabel: string;
  nextWindow: string;
  operationalFocus: string;
  nightlyRateLabel: string;
  channels: string[];
  channelsLabel: string;
  detailHref: string;
};

type ChannelPayload = {
  name: string;
  active?: boolean;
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
    header: "Stato portfolio",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={propertyStatusVariants[row.status]} dot />,
  },
  {
    key: "nextWindow",
    header: "Prossimo soggiorno",
    sortable: true,
  },
  {
    key: "operationalFocus",
    header: "Priorità operativa",
    sortable: true,
  },
  {
    key: "nightlyRateLabel",
    header: "Tariffa notte",
    sortable: true,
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
        Apri workspace →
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

function parseChannels(value: string): string[] {
  try {
    const parsed = JSON.parse(value || "[]") as ChannelPayload[];
    return parsed
      .filter((channel) => channel && typeof channel.name === "string" && channel.active !== false)
      .map((channel) => channel.name);
  } catch {
    return [];
  }
}

export default async function PropertiesPage() {
  const session = await requireAuth();
  const today = new Date().toISOString().slice(0, 10);

  const properties = await prisma.property.findMany({
    where: { userId: session.userId },
    include: {
      bookings: {
        orderBy: { startDate: "asc" },
      },
      cleaningTasks: {
        where: {
          status: {
            in: ["pending", "notified", "in_progress", "photos_uploaded", "verified"],
          },
        },
        orderBy: { createdAt: "desc" },
      },
      icalFeeds: true,
    },
    orderBy: { name: "asc" },
  });

  const propertyIds = properties.map((property) => property.id);
  const deadlines = propertyIds.length
    ? await prisma.complianceDeadline.findMany({
        where: {
          propertyId: { in: propertyIds },
          status: { in: ["pending", "overdue"] },
        },
        orderBy: { dueDate: "asc" },
      })
    : [];

  const deadlinesByProperty = new Map<string, typeof deadlines>();
  deadlines.forEach((deadline) => {
    const bucket = deadlinesByProperty.get(deadline.propertyId) ?? [];
    bucket.push(deadline);
    deadlinesByProperty.set(deadline.propertyId, bucket);
  });

  const rows: PropertyRow[] = properties.map((property) => {
    const channels = parseChannels(property.channels);
    const currentStay = property.bookings.find(
      (booking) => booking.startDate <= today && booking.endDate > today
    );
    const nextStay = property.bookings.find((booking) => booking.startDate >= today) ?? currentStay;
    const openCleaning = property.cleaningTasks[0];
    const propertyDeadlines = deadlinesByProperty.get(property.id) ?? [];
    const openDocuments = property.bookings.filter(
      (booking) => booking.endDate >= today && booking.documents !== "Ricevuti"
    );

    const operationalFocus = propertyDeadlines.length
      ? `Compliance ${propertyDeadlines[0].status === "overdue" ? "scaduta" : "in arrivo"}: ${propertyDeadlines[0].description || propertyDeadlines[0].type}`
      : openDocuments.length
        ? `${openDocuments.length} soggiorno/i con documenti da verificare`
        : openCleaning
          ? `Pulizia ${openCleaning.status.replaceAll("_", " ")}`
          : property.icalFeeds.some((feed) => !feed.lastSyncAt || feed.syncStatus === "error")
            ? "Sincronizzazione canali da verificare"
            : "Operatività allineata";

    return {
      id: property.id,
      name: property.name,
      location: `${property.city}, ${property.province}`,
      address: property.address,
      status: property.status as PropertyStatus,
      statusLabel: propertyStatusLabels[property.status as PropertyStatus] ?? property.status,
      nextWindow: nextStay
        ? `${formatDate(nextStay.startDate)} → ${formatDate(nextStay.endDate)} · ${nextStay.guestName}`
        : "Nessun soggiorno confermato",
      operationalFocus,
      nightlyRateLabel: formatCurrency(property.nightlyRate),
      channels,
      channelsLabel: channels.join(", "),
      detailHref: `/dashboard/properties/${property.id}`,
    };
  });

  const urgentRows = rows
    .filter((row) => row.operationalFocus !== "Operatività allineata")
    .slice(0, 3);
  const openDocuments = properties.reduce(
    (total, property) =>
      total + property.bookings.filter((booking) => booking.endDate >= today && booking.documents !== "Ricevuti").length,
    0
  );
  const openCleanings = properties.reduce((total, property) => total + property.cleaningTasks.length, 0);
  const unsyncedFeeds = properties.reduce(
    (total, property) => total + property.icalFeeds.filter((feed) => !feed.lastSyncAt || feed.syncStatus === "error").length,
    0
  );

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Proprietà" }]} />

      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Workflow proprietà
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Workspace portfolio e handoff operativi</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Priorità, soggiorni imminenti, sincronizzazioni e task aperti per ogni proprietà, con una lettura pensata per le decisioni quotidiane.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Proprietà gestite" value={String(properties.length)} helper="Portafoglio attivo su dati Prisma" />
        <MetricCard label="Compliance aperta" value={String(deadlines.length)} helper="Scadenze pending o overdue da smaltire" accent="text-amber-600" />
        <MetricCard label="Pulizie da coordinare" value={String(openCleanings)} helper="Task ancora aperti o in verifica" accent="text-indigo-600" />
        <MetricCard label="Documenti / sync critici" value={String(openDocuments + unsyncedFeeds)} helper="Mix di documenti ospite e feed da controllare" accent="text-rose-600" />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Vista portfolio</h2>
              <p className="text-sm text-slate-500">Cerca una proprietà e apri il dettaglio operativo completo.</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {rows.length} record
              </span>
              <Link href="/dashboard/properties/new" className="rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700">
                + Nuova proprietà
              </Link>
            </div>
          </div>
          <div className="mt-4">
            <DataTable<PropertyRow>
              columns={columns}
              data={rows}
              rowKey={(row) => row.id}
              searchable
              searchPlaceholder="Cerca proprietà, priorità o canali..."
              emptyMessage="Aggiungi una proprietà per attivare il workflow operativo."
            />
          </div>
        </div>

        <aside className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Azioni prioritarie</h2>
              <p className="text-sm text-slate-500">Le tre proprietà che richiedono attenzione adesso.</p>
            </div>
            <Link href="/dashboard/compliance" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
              Vai a compliance →
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {urgentRows.length ? (
              urgentRows.map((row) => (
                <article key={`urgent-${row.id}`} className="rounded-2xl border border-slate-100 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{row.name}</p>
                      <p className="mt-1 text-sm text-slate-500">{row.nextWindow}</p>
                    </div>
                    <StatusBadge label={row.statusLabel} variant={propertyStatusVariants[row.status]} dot />
                  </div>
                  <p className="mt-3 rounded-2xl bg-amber-50 px-3 py-3 text-sm text-amber-700">
                    {row.operationalFocus}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-sm">
                    <Link href={row.detailHref} className="rounded-full bg-indigo-600 px-3 py-2 font-semibold text-white hover:bg-indigo-700">
                      Apri proprietà
                    </Link>
                    <Link href="/dashboard/channels" className="rounded-full border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
                      Canali
                    </Link>
                    <Link href="/dashboard/communications" className="rounded-full border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
                      Messaggi
                    </Link>
                  </div>
                </article>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50 px-4 py-6 text-sm text-emerald-700">
                Nessuna priorità urgente: il portfolio è allineato su documenti, pulizie e compliance.
              </div>
            )}
          </div>
        </aside>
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
