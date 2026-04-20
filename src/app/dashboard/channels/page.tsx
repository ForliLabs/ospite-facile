import { getExportFeedUrl } from "@/lib/ical";
import { prisma } from "@/lib/prisma";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://ospitefacile.it";

function getSyncBadge(status: string) {
  if (status === "syncing") return "bg-blue-50 text-blue-700";
  if (status === "error") return "bg-rose-50 text-rose-700";
  return "bg-emerald-50 text-emerald-700";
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

export default async function ChannelsPage() {
  const [properties, conflicts] = await Promise.all([
    prisma.property.findMany({
      include: {
        icalFeeds: {
          orderBy: [{ direction: "asc" }, { channel: "asc" }],
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.channelConflict.findMany({
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Feature 4 · iCal channel sync engine
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Canali e sincronizzazioni iCal</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Controlla feed import/export, ultimo sync per canale e possibili conflitti di disponibilità tra portali esterni e sito diretto.
        </p>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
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
                    {property.icalFeeds.map((feed) => (
                      <div key={feed.id} className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-medium text-slate-900">{feed.channel}</p>
                            <p className="text-slate-500">Direzione: {feed.direction}</p>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getSyncBadge(feed.syncStatus)}`}>
                            {feed.syncStatus}
                          </span>
                        </div>
                        <p className="mt-3 break-all rounded-xl bg-white px-3 py-3 text-xs text-slate-500">
                          {feed.feedUrl}
                        </p>
                        <div className="mt-3 flex flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                          <span>Ultimo sync: {formatDateTime(feed.lastSyncAt)}</span>
                          <span>{feed.errorMsg ?? "Nessun errore attivo"}</span>
                        </div>
                      </div>
                    ))}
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
            <h2 className="text-lg font-semibold text-slate-900">Stato conflitti</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              {conflicts.length ? (
                conflicts.map((conflict) => (
                  <div key={conflict.id} className="rounded-2xl bg-rose-50 p-4 text-rose-700">
                    <p className="font-semibold">{conflict.sourceA} ↔ {conflict.sourceB}</p>
                    <p className="mt-2">{conflict.dateStart} → {conflict.dateEnd}</p>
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

          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Linee guida sync</h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="rounded-2xl bg-slate-50 px-4 py-3">Import feed ogni 15 minuti per blocchi e prenotazioni esterne.</li>
              <li className="rounded-2xl bg-slate-50 px-4 py-3">Export iCal dedicato per ogni proprietà verso sito diretto e partner locali.</li>
              <li className="rounded-2xl bg-slate-50 px-4 py-3">Alert automatici attivabili quando un feed entra in stato error.</li>
            </ul>
          </section>
        </div>
      </section>
    </div>
  );
}
