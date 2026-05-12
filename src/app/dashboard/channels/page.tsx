import { getExportFeedUrl } from "@/lib/ical";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://ospitefacile.it";

function getSyncBadge(status: string, lastSyncAt: Date | null) {
  if (status === "error") return { label: "Errore", className: "bg-rose-50 text-rose-700" };
  if (!lastSyncAt) return { label: "Da inizializzare", className: "bg-amber-50 text-amber-700" };
  if (status === "syncing") return { label: "Sync in corso", className: "bg-blue-50 text-blue-700" };
  return { label: "Allineato", className: "bg-emerald-50 text-emerald-700" };
}

function formatDateTime(value: Date | null) {
  if (!value) {
    return "Mai sincronizzato";
  }

  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function maskUrl(value: string) {
  try {
    const url = new URL(value);
    const tail = url.pathname.split("/").filter(Boolean).slice(-2).join("/");
    return `${url.origin}/…/${tail || "feed"}`;
  } catch {
    return value.length > 48 ? `${value.slice(0, 45)}…` : value;
  }
}

export default async function ChannelsPage() {
  const session = await requireAuth();
  const properties = await prisma.property.findMany({
    where: { userId: session.userId },
    include: {
      icalFeeds: {
        orderBy: [{ direction: "asc" }, { channel: "asc" }],
      },
    },
    orderBy: { name: "asc" },
  });

  const propertyIds = properties.map((property) => property.id);
  const conflicts = propertyIds.length
    ? await prisma.channelConflict.findMany({
        where: { propertyId: { in: propertyIds } },
        orderBy: { createdAt: "desc" },
      })
    : [];

  const problematicFeeds = properties.flatMap((property) =>
    property.icalFeeds
      .filter((feed) => feed.syncStatus === "error" || !feed.lastSyncAt)
      .map((feed) => ({ propertyName: property.name, feed }))
  );

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Channel sync · iteration 2
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Canali e sincronizzazioni iCal</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Una vista più leggibile e operativa per capire quali feed sono da inizializzare, quali sono in errore e dove ci sono conflitti da risolvere.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Feed collegati" value={String(properties.reduce((total, property) => total + property.icalFeeds.length, 0))} helper="Import iCal censiti sul portfolio" />
        <MetricCard label="Da inizializzare" value={String(problematicFeeds.filter((item) => !item.feed.lastSyncAt).length)} helper="Feed mai sincronizzati o senza primo fetch" accent="text-amber-600" />
        <MetricCard label="In errore" value={String(problematicFeeds.filter((item) => item.feed.syncStatus === "error").length)} helper="Feed con problemi attivi di import" accent="text-rose-600" />
        <MetricCard label="Conflitti aperti" value={String(conflicts.filter((conflict) => conflict.status === "open").length)} helper="Sovrapposizioni ancora da gestire" accent="text-indigo-600" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Canali collegati per proprietà</h2>
          <div className="mt-4 space-y-4">
            {properties.map((property) => {
              const exportUrl = getExportFeedUrl(property.id, baseUrl);

              return (
                <article key={property.id} className="rounded-2xl border border-slate-100 p-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-sm text-slate-500">{property.city}</p>
                      <h3 className="mt-1 text-lg font-semibold text-slate-900">{property.name}</h3>
                    </div>
                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {property.icalFeeds.length} feed import collegati
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {property.icalFeeds.length ? (
                      property.icalFeeds.map((feed) => {
                        const badge = getSyncBadge(feed.syncStatus, feed.lastSyncAt);

                        return (
                          <div key={feed.id} className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <p className="font-medium text-slate-900">{feed.channel}</p>
                                <p className="text-slate-500">Direzione: {feed.direction}</p>
                              </div>
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}>
                                {badge.label}
                              </span>
                            </div>
                            <p className="mt-3 rounded-xl bg-white px-3 py-3 font-mono text-xs text-slate-500">
                              {maskUrl(feed.feedUrl)}
                            </p>
                            <div className="mt-3 flex flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                              <span>Ultimo sync: {formatDateTime(feed.lastSyncAt)}</span>
                              <span>{feed.errorMsg ?? "Nessun errore attivo"}</span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500">
                        Nessun feed import configurato per questa proprietà.
                      </div>
                    )}
                  </div>

                  <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-900">Feed export Ospite Facile</p>
                    <p className="mt-2 break-all rounded-xl bg-white px-3 py-3 text-xs text-slate-500">{exportUrl}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Priorità sync</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              {problematicFeeds.length ? (
                problematicFeeds.slice(0, 5).map((item) => (
                  <div key={`${item.propertyName}-${item.feed.id}`} className="rounded-2xl bg-amber-50 p-4 text-amber-800">
                    <p className="font-semibold">{item.propertyName} · {item.feed.channel}</p>
                    <p className="mt-2">
                      {!item.feed.lastSyncAt
                        ? "Primo sync non ancora eseguito: verifica URL sorgente e avvia il feed."
                        : item.feed.errorMsg || "Ultimo sync fallito: controlla integrità del feed o autenticazione."}
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-700">
                  Tutti i feed hanno almeno un sync registrato e nessun errore aperto.
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Conflitti rilevati</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              {conflicts.length ? (
                conflicts.map((conflict) => (
                  <div key={conflict.id} className="rounded-2xl bg-rose-50 p-4 text-rose-700">
                    <p className="font-semibold">{properties.find((property) => property.id === conflict.propertyId)?.name ?? conflict.propertyId}</p>
                    <p className="mt-2">{conflict.sourceA} ↔ {conflict.sourceB}</p>
                    <p className="mt-1">{conflict.dateStart} → {conflict.dateEnd}</p>
                    <p className="mt-1 text-rose-600">Stato: {conflict.status}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-700">
                  Nessun conflitto rilevato: disponibilità allineata su tutti i canali collegati.
                </div>
              )}
            </div>
          </section>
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
