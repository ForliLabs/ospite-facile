import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/ui/status-badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { PropertyDeleteButton } from "@/components/property-delete-button";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type PhotoLabel = string;
type ChannelPayload = {
  name: string;
  active?: boolean;
};

type AvailabilityDay = {
  label: string;
  occupied: boolean;
  guestName?: string;
};

type ChecklistItem = {
  task: string;
  done: boolean;
};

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

function formatDateTime(value: Date | null) {
  if (!value) {
    return "Mai registrato";
  }

  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function parsePhotos(value: string): PhotoLabel[] {
  try {
    const parsed = JSON.parse(value || "[]") as string[];
    return Array.isArray(parsed) ? parsed.filter((photo): photo is string => typeof photo === "string") : [];
  } catch {
    return [];
  }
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

function parseChecklist(value: string): ChecklistItem[] {
  try {
    const parsed = JSON.parse(value || "[]") as ChecklistItem[];
    return Array.isArray(parsed)
      ? parsed.map((item) => ({
          task: typeof item?.task === "string" ? item.task : "Task",
          done: Boolean(item?.done),
        }))
      : [];
  } catch {
    return [];
  }
}

function buildAvailability(bookings: Array<{ startDate: string; endDate: string; guestName: string }>): AvailabilityDay[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: 10 }).map((_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    const isoDate = date.toISOString().slice(0, 10);
    const activeBooking = bookings.find(
      (booking) => booking.startDate <= isoDate && booking.endDate > isoDate
    );

    return {
      label: new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short" }).format(date),
      occupied: Boolean(activeBooking),
      guestName: activeBooking?.guestName,
    };
  });
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAuth();
  const { id } = await params;

  const property = await prisma.property.findFirst({
    where: {
      id,
      userId: session.userId,
    },
    include: {
      bookings: {
        orderBy: { startDate: "asc" },
      },
      compliance: true,
      safetyChecklist: true,
      complianceChecklist: true,
      cleaningTasks: {
        include: {
          cleaner: {
            include: { user: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      icalFeeds: {
        orderBy: [{ direction: "asc" }, { channel: "asc" }],
      },
      pricingSuggestions: {
        where: { status: "pending" },
        orderBy: { date: "asc" },
        take: 5,
      },
    },
  });

  if (!property) {
    notFound();
  }

  const [deadlines, recentMessages] = await Promise.all([
    prisma.complianceDeadline.findMany({
      where: {
        propertyId: property.id,
        status: { in: ["pending", "overdue"] },
      },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    prisma.communicationLog.findMany({
      where: {
        booking: {
          propertyId: property.id,
        },
      },
      include: {
        booking: {
          select: {
            guestName: true,
            startDate: true,
            endDate: true,
            channel: true,
          },
        },
      },
      orderBy: [{ sentAt: "desc" }, { createdAt: "desc" }],
      take: 5,
    }),
  ]);

  const photos = parsePhotos(property.photos);
  const channels = parseChannels(property.channels);
  const availability = buildAvailability(property.bookings);
  const today = new Date().toISOString().slice(0, 10);
  const nextArrival = property.bookings.find((booking) => booking.endDate >= today) ?? null;
  const activeCleaning = property.cleaningTasks.find((task) => task.status !== "completed") ?? null;
  const activeCleaningChecklist = activeCleaning ? parseChecklist(activeCleaning.checklist) : [];
  const nextDeadline = deadlines[0] ?? null;
  const latestMessage = recentMessages[0] ?? null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3">
        <Breadcrumbs
          items={[
            { label: "Proprietà", href: "/dashboard/properties" },
            { label: property.name },
          ]}
        />
        <section className="flex flex-col gap-4 rounded-3xl border border-indigo-100 bg-white p-8 shadow-sm lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-500">
              {property.city}, {property.province}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">{property.name}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{property.description || "Aggiungi una descrizione per migliorare il briefing del team operativo."}</p>
            <p className="mt-4 text-sm text-slate-500">{property.address}</p>
          </div>
          <div className="space-y-3">
            <div className="rounded-2xl bg-indigo-50 px-5 py-4 text-sm text-indigo-700">
              <p className="font-semibold">Tariffa notte</p>
              <p className="mt-1 text-2xl font-bold">{formatCurrency(property.nightlyRate)}</p>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <Link href={`/dashboard/bookings/new?propertyId=${property.id}`} className="rounded-full bg-indigo-600 px-3 py-2 font-semibold text-white hover:bg-indigo-700">
                + Nuova prenotazione
              </Link>
              <Link href={`/dashboard/properties/${property.id}/edit`} className="rounded-full bg-indigo-600 px-3 py-2 font-semibold text-white hover:bg-indigo-700">
                Modifica proprietà
              </Link>
              <Link href="/dashboard/pricing" className="rounded-full border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
                Pricing
              </Link>
              <Link href="/dashboard/channels" className="rounded-full border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
                Canali
              </Link>
              <Link href="/dashboard/communications" className="rounded-full border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
                Messaggi
              </Link>
              <Link href="/dashboard/compliance" className="rounded-full border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
                Compliance
              </Link>
              <PropertyDeleteButton propertyId={property.id} propertyName={property.name} />
            </div>
          </div>
        </section>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <WorkspaceCard
          title="Prossimo arrivo"
          value={nextArrival ? nextArrival.guestName : "Nessun arrivo"}
          helper={nextArrival ? `${formatDate(nextArrival.startDate)} → ${formatDate(nextArrival.endDate)} · ${nextArrival.channel}` : "Nessun soggiorno confermato nel breve periodo"}
        />
        <WorkspaceCard
          title="Pulizia / turnover"
          value={activeCleaning ? activeCleaning.status.replaceAll("_", " ") : "Allineato"}
          helper={activeCleaning ? `${activeCleaning.cleaner?.user?.name ?? "Da assegnare"} · checkout ${activeCleaning.checkoutTime || "—"}` : "Nessun task aperto per questa proprietà"}
          accent={activeCleaning ? "text-amber-600" : "text-emerald-600"}
        />
        <WorkspaceCard
          title="Compliance"
          value={nextDeadline ? nextDeadline.type.replaceAll("_", " ") : property.compliance?.cinStatus ?? "Registrato"}
          helper={nextDeadline ? `Scadenza ${nextDeadline.dueDate}` : `ISTAT ${property.compliance?.istatStatus ?? "Da inviare"}`}
          accent={nextDeadline ? "text-rose-600" : "text-indigo-600"}
        />
        <WorkspaceCard
          title="Ultimo contatto guest"
          value={latestMessage ? latestMessage.booking.guestName : "Nessun log"}
          helper={latestMessage ? `${latestMessage.note || latestMessage.subject || latestMessage.body} · ${formatDateTime(latestMessage.sentAt)}` : "Apri la dashboard comunicazioni per inviare un aggiornamento"}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Foto proprietà</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {photos.length ? (
              photos.map((photo) => (
                <div
                  key={photo}
                  className="flex aspect-[4/3] items-end rounded-2xl bg-gradient-to-br from-indigo-100 via-white to-purple-100 p-4 text-sm font-medium text-slate-700"
                >
                  {photo}
                </div>
              ))
            ) : (
              <div className="md:col-span-3 rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-sm text-slate-500">
                Nessuna galleria caricata: aggiungi foto per allineare team operativo e booking site.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Canali attivi</h2>
            <div className="mt-4 space-y-3">
              {channels.length ? (
                channels.map((channel) => (
                  <div key={channel} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                    <span className="font-medium text-slate-900">{channel}</span>
                    <span className="font-semibold text-emerald-600">✓</span>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                  Nessun canale attivo configurato in anagrafica proprietà.
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Sync iCal</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              {property.icalFeeds.length ? (
                property.icalFeeds.map((feed) => (
                  <div key={feed.id} className="rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-slate-900">{feed.channel}</p>
                      <StatusBadge label={feed.syncStatus} variant={feed.syncStatus === "error" ? "error" : feed.lastSyncAt ? "success" : "warning"} dot />
                    </div>
                    <p className="mt-2 break-all text-xs text-slate-500">{feed.feedUrl}</p>
                    <p className="mt-2 text-xs text-slate-500">Ultimo sync: {formatDateTime(feed.lastSyncAt)}</p>
                    {feed.errorMsg ? <p className="mt-1 text-xs text-rose-600">{feed.errorMsg}</p> : null}
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                  Nessun feed import configurato per questa proprietà.
                </div>
              )}
            </div>
          </section>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Calendario e soggiorni</h2>
          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[720px] space-y-4">
              <div className="grid grid-cols-10 gap-2 text-center text-xs font-medium text-slate-500">
                {availability.map((day) => (
                  <div key={day.label}>{day.label}</div>
                ))}
              </div>
              <div className="grid grid-cols-10 gap-2">
                {availability.map((day) => (
                  <div
                    key={`${day.label}-${property.id}`}
                    className={`rounded-2xl px-2 py-4 text-center text-xs font-semibold ${
                      day.occupied ? "bg-indigo-100 text-indigo-700" : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    <div>{day.occupied ? "Occupato" : "Libero"}</div>
                    {day.guestName ? <div className="mt-1 font-normal">{day.guestName}</div> : null}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700">Prenotazioni</h3>
              <Link
                href={`/dashboard/bookings/new?propertyId=${property.id}`}
                className="rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                + Nuova prenotazione
              </Link>
            </div>
            {property.bookings.length ? (
              property.bookings.map((booking) => (
                <div key={booking.id} className="rounded-2xl border border-slate-100 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{booking.guestName}</p>
                      <p className="text-sm text-slate-500">
                        {formatDate(booking.startDate)} → {formatDate(booking.endDate)} · {booking.channel}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge label={booking.checkInStatus} variant={booking.documents === "Ricevuti" ? "success" : "warning"} />
                      <StatusBadge label={`Documenti ${booking.documents}`} variant={booking.documents === "Ricevuti" ? "success" : booking.documents === "Da verificare" ? "warning" : "error"} />
                      <Link
                        href={`/dashboard/bookings/${booking.id}/edit`}
                        className="text-xs font-semibold text-indigo-600 transition hover:text-indigo-800"
                      >
                        Modifica
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-sm text-slate-500">
                Nessuna prenotazione associata a questa proprietà.
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Task operativi aperti</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              {activeCleaning ? (
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="font-medium text-slate-900">Pulizia {activeCleaning.status.replaceAll("_", " ")}</p>
                  <p className="mt-2">Cleaner: {activeCleaning.cleaner?.user?.name ?? "Da assegnare"}</p>
                  <p>
                    Checklist: {activeCleaningChecklist.filter((item) => item.done).length}/{activeCleaningChecklist.length || 0}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-slate-500">
                  Nessun task di cleaning aperto.
                </div>
              )}
              {deadlines.length ? (
                deadlines.map((deadline) => (
                  <div key={deadline.id} className="rounded-2xl bg-rose-50 p-4 text-rose-700">
                    <p className="font-semibold">{deadline.type.replaceAll("_", " ")}</p>
                    <p className="mt-2">{deadline.description || "Scadenza operativa"}</p>
                    <p className="mt-1 text-sm">Due date: {deadline.dueDate}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-700">
                  Nessuna scadenza compliance aperta.
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Pricing e compliance</h2>
            <dl className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <dt>Tariffa weekend</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(property.weekendRate)}</dd>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <dt>Soggiorno minimo</dt>
                <dd className="font-semibold text-slate-900">{property.minNights} notti</dd>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <dt>Fee pulizia</dt>
                <dd className="font-semibold text-slate-900">{formatCurrency(property.cleaningFee)}</dd>
              </div>
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                <dt>CIN</dt>
                <dd className="font-semibold text-slate-900">{property.compliance?.cinCode || property.cinCode || "Da configurare"}</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-2xl bg-indigo-50 px-4 py-3 text-sm text-indigo-700">
              Strategia smart pricing: {property.smartPricing || "Nessuna nota strategica ancora registrata."}
            </p>
            <div className="mt-4 space-y-2 text-sm text-slate-600">
              {property.pricingSuggestions.length ? (
                property.pricingSuggestions.map((suggestion) => (
                  <div key={suggestion.id} className="rounded-2xl border border-slate-100 p-3">
                    <p className="font-medium text-slate-900">{formatDate(suggestion.date)}</p>
                    <p className="mt-1">{formatCurrency(suggestion.currentRate)} → {formatCurrency(suggestion.suggestedRate)}</p>
                    <p className="mt-1 text-xs text-slate-500">{suggestion.reason}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-slate-500">
                  Nessun suggerimento pricing pendente.
                </div>
              )}
            </div>
          </section>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Checklist compliance e sicurezza</h2>
          <div className="mt-4 space-y-4">
            {[...property.complianceChecklist, ...property.safetyChecklist].length ? (
              [...property.complianceChecklist, ...property.safetyChecklist].map((item) => (
                <div key={`${item.id}-${item.label}`} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                  <span className="text-slate-700">{item.label}</span>
                  <StatusBadge label={item.completed ? "OK" : "Da completare"} variant={item.completed ? "success" : "warning"} />
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                Nessuna checklist registrata per questa proprietà.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Cronologia comunicazioni ospite</h2>
          <div className="mt-4 space-y-3 text-sm text-slate-600">
            {recentMessages.length ? (
              recentMessages.map((message) => (
                <article key={message.id} className="rounded-2xl border border-slate-100 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900">{message.booking.guestName}</p>
                      <p className="text-slate-500">
                        {formatDate(message.booking.startDate)} → {formatDate(message.booking.endDate)} · {message.booking.channel}
                      </p>
                    </div>
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {message.channel}
                    </span>
                  </div>
                  <p className="mt-3 text-slate-700">{message.note || message.subject || message.body}</p>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span>{message.status}</span>
                    <span>{formatDateTime(message.sentAt)}</span>
                  </div>
                </article>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-slate-500">
                Nessun log recente: usa il workspace comunicazioni per inviare il prossimo aggiornamento.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function WorkspaceCard({
  title,
  value,
  helper,
  accent = "text-slate-950",
}: {
  title: string;
  value: string;
  helper: string;
  accent?: string;
}) {
  return (
    <article className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <p className={`mt-2 text-2xl font-bold ${accent}`}>{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-500">{helper}</p>
    </article>
  );
}
