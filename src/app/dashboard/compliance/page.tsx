import Link from "next/link";
import { StatusBadge } from "@/components/ui/status-badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default async function CompliancePage() {
  const session = await requireAuth();
  const properties = await prisma.property.findMany({
    where: { userId: session.userId },
    include: {
      compliance: true,
      safetyChecklist: true,
      complianceChecklist: true,
      bookings: {
        include: {
          alloggiatiFiling: true,
          tassaRecord: true,
        },
        orderBy: { startDate: "asc" },
      },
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
        orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      })
    : [];

  const propertyMap = new Map(properties.map((property) => [property.id, property]));
  const pendingFilings = properties.flatMap((property) =>
    property.bookings.filter((booking) => booking.alloggiatiFiling?.status !== "Inviato")
  );
  const taxToRemit = properties.reduce(
    (total, property) => total + (property.compliance?.tassaDaVersare ?? 0),
    0
  );
  const compliantProperties = properties.filter(
    (property) =>
      property.compliance?.cinStatus === "Registrato" &&
      property.complianceChecklist.every((item) => item.completed) &&
      property.safetyChecklist.every((item) => item.completed)
  ).length;

  return (
    <div className="space-y-8">
      <Breadcrumbs items={[{ label: "Compliance" }]} />
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Compliance cockpit · iteration 2
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Compliance italiana guidata dalle scadenze</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          CIN, Alloggiati Web, tassa di soggiorno e checklist sicurezza in un flusso operativo che mette in evidenza ciò che va chiuso oggi.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Proprietà compliant" value={`${compliantProperties}/${properties.length || 0}`} helper="Checklist e CIN completamente allineati" accent="text-emerald-600" />
        <MetricCard label="Scadenze aperte" value={String(deadlines.length)} helper="Deadline pending o overdue in coda" accent="text-rose-600" />
        <MetricCard label="Invii Alloggiati" value={String(pendingFilings.length)} helper="Prenotazioni con filing ancora da completare" accent="text-amber-600" />
        <MetricCard label="Tassa da versare" value={formatCurrency(taxToRemit)} helper="Totale da versare sulle proprietà monitorate" accent="text-indigo-600" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Coda scadenze operative</h2>
              <p className="text-sm text-slate-500">Le pratiche che richiedono una decisione o un invio nel breve periodo.</p>
            </div>
            <Link href="/dashboard/compliance-engine" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
              Apri motore multi-regione →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {deadlines.length ? (
              deadlines.map((deadline) => {
                const property = propertyMap.get(deadline.propertyId);
                const isOverdue = deadline.status === "overdue";

                return (
                  <article key={deadline.id} className={`rounded-2xl border p-4 ${isOverdue ? "border-rose-200 bg-rose-50" : "border-amber-200 bg-amber-50"}`}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">{property?.name ?? deadline.propertyId}</p>
                        <p className="mt-1 text-sm text-slate-600">{deadline.description || deadline.type.replaceAll("_", " ")}</p>
                      </div>
                      <StatusBadge label={isOverdue ? "Overdue" : "Da pianificare"} variant={isOverdue ? "error" : "warning"} dot />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <span className="rounded-full bg-white px-3 py-1 font-medium">Scadenza {deadline.dueDate}</span>
                      <Link href={`/dashboard/properties/${deadline.propertyId}`} className="rounded-full border border-white/70 bg-white px-3 py-1 font-semibold text-indigo-700 hover:bg-indigo-50">
                        Apri proprietà
                      </Link>
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50 px-4 py-6 text-sm text-emerald-700">
                Nessuna scadenza aperta: il cockpit compliance è allineato.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Stato invii Alloggiati Web</h2>
          <div className="mt-4 space-y-3">
            {pendingFilings.length ? (
              pendingFilings.map((booking) => (
                <article key={booking.id} className="rounded-2xl border border-slate-100 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{booking.guestName}</p>
                      <p className="text-sm text-slate-500">{propertyMap.get(booking.propertyId)?.name}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <StatusBadge label={booking.alloggiatiFiling?.status ?? "Da inviare"} variant={booking.alloggiatiFiling?.status === "Programmato" ? "info" : booking.alloggiatiFiling?.status === "Inviato" ? "success" : "warning"} />
                      <StatusBadge label={`Documenti ${booking.documents}`} variant={booking.documents === "Ricevuti" ? "success" : booking.documents === "Da verificare" ? "warning" : "error"} />
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="rounded-2xl bg-emerald-50 px-4 py-6 text-sm text-emerald-700">
                Tutti gli invii Alloggiati risultano completati o programmati correttamente.
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        {properties.map((property) => {
          const completion = property.complianceChecklist.filter((item) => item.completed).length;
          const safetyCompletion = property.safetyChecklist.filter((item) => item.completed).length;
          const propertyDeadlines = deadlines.filter((deadline) => deadline.propertyId === property.id);

          return (
            <article key={property.id} className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-slate-500">{property.city}</p>
                  <h2 className="mt-1 text-xl font-semibold text-slate-900">{property.name}</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label={property.compliance?.cinStatus ?? property.cinStatus ?? "Da verificare"} variant={(property.compliance?.cinStatus ?? property.cinStatus) === "Registrato" ? "success" : "warning"} dot />
                  <StatusBadge label={`ISTAT ${property.compliance?.istatStatus ?? property.istatStatus}`} variant={(property.compliance?.istatStatus ?? property.istatStatus) === "Inviato" ? "success" : "warning"} />
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  <p className="text-slate-400">Checklist compliance</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{completion}/{property.complianceChecklist.length}</p>
                  <p className="mt-1">Elementi completati</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                  <p className="text-slate-400">Sicurezza</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{safetyCompletion}/{property.safetyChecklist.length}</p>
                  <p className="mt-1">Check completati</p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-sm text-slate-600">
                {(property.complianceChecklist.length ? property.complianceChecklist : property.safetyChecklist).slice(0, 4).map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                    <span>{item.label}</span>
                    <StatusBadge label={item.completed ? "OK" : "Verifica"} variant={item.completed ? "success" : "warning"} />
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl bg-indigo-50 px-4 py-4 text-sm text-indigo-700">
                <p className="font-semibold">Tassa di soggiorno da versare</p>
                <p className="mt-1 text-2xl font-bold">{formatCurrency(property.compliance?.tassaDaVersare ?? 0)}</p>
                <p className="mt-2">Scadenze aperte: {propertyDeadlines.length}</p>
              </div>
            </article>
          );
        })}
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
