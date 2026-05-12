import Link from "next/link";
import { DataTable, StatusBadge, type Column } from "@/components/ui";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type CleaningRow = Record<string, unknown> & {
  id: string;
  propertyName: string;
  cleanerName: string;
  status: string;
  statusLabel: string;
  checkoutTime: string;
  checklistProgress: string;
  photoCount: number;
};

type ChecklistItem = {
  task: string;
  done: boolean;
};

const statusVariants: Record<string, "warning" | "info" | "success" | "neutral"> = {
  pending: "warning",
  notified: "info",
  in_progress: "info",
  photos_uploaded: "info",
  verified: "success",
  completed: "success",
};

const columns: Column<CleaningRow>[] = [
  { key: "propertyName", header: "Proprietà", sortable: true },
  { key: "cleanerName", header: "Cleaner", sortable: true },
  {
    key: "statusLabel",
    header: "Stato",
    sortable: true,
    render: (row) => <StatusBadge label={row.statusLabel} variant={statusVariants[row.status] ?? "neutral"} dot />,
  },
  { key: "checkoutTime", header: "Checkout", sortable: true },
  { key: "checklistProgress", header: "Checklist", sortable: true },
  { key: "photoCount", header: "Foto", sortable: true },
];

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

function parsePhotos(value: string): string[] {
  try {
    const parsed = JSON.parse(value || "[]") as string[];
    return Array.isArray(parsed) ? parsed.filter((photo): photo is string => typeof photo === "string") : [];
  } catch {
    return [];
  }
}

function formatStatusLabel(status: string) {
  return status.replaceAll("_", " ");
}

export default async function CleaningPage() {
  const session = await requireAuth();
  const [tasks, cleaners] = await Promise.all([
    prisma.cleaningTask.findMany({
      where: {
        property: { userId: session.userId },
      },
      include: {
        property: true,
        cleaner: {
          include: { user: true },
        },
      },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.cleanerProfile.findMany({
      where: {
        assignments: {
          some: {
            property: { userId: session.userId },
          },
        },
      },
      include: {
        user: true,
        assignments: {
          include: { property: true },
        },
      },
      orderBy: { totalCleanings: "desc" },
    }),
  ]);

  const rows: CleaningRow[] = tasks.map((task) => {
    const checklist = parseChecklist(task.checklist);
    const photos = parsePhotos(task.photos);
    const completed = checklist.filter((item) => item.done).length;

    return {
      id: task.id,
      propertyName: task.property.name,
      cleanerName: task.cleaner?.user?.name ?? "Da assegnare",
      status: task.status,
      statusLabel: formatStatusLabel(task.status),
      checkoutTime: task.checkoutTime || "—",
      checklistProgress: `${completed}/${checklist.length || 0}`,
      photoCount: photos.length,
    };
  });

  const pendingTasks = tasks.filter((task) => task.status === "pending" || task.status === "notified");
  const inProgressTasks = tasks.filter((task) => ["in_progress", "photos_uploaded", "verified"].includes(task.status));
  const unassignedTasks = tasks.filter((task) => !task.cleanerId);
  const completedTasks = tasks.filter((task) => task.status === "completed");

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 p-8 text-white shadow-lg shadow-indigo-200">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">
          Cleaning coordination · iteration 2
        </p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Coordinamento pulizie e turnover</h1>
        <p className="mt-3 max-w-3xl text-sm text-indigo-100 sm:text-base">
          Task reali, avanzamento checklist, foto caricate e copertura del team in un’unica vista per il property manager.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Da coordinare" value={String(pendingTasks.length)} helper="Task ancora da avviare" accent="text-amber-600" />
        <MetricCard label="In lavorazione" value={String(inProgressTasks.length)} helper="Attività con lavori o verifica foto" accent="text-indigo-600" />
        <MetricCard label="Senza assegnatario" value={String(unassignedTasks.length)} helper="Handoff che richiedono staff" accent="text-rose-600" />
        <MetricCard label="Completate" value={String(completedTasks.length)} helper="Task chiusi dal team" accent="text-emerald-600" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Task pulizie</h2>
              <p className="text-sm text-slate-500">Vista unificata di stato, checklist e prove fotografiche.</p>
            </div>
            <Link href="/cleaner" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">
              Apri app cleaner →
            </Link>
          </div>
          <div className="mt-4">
            <DataTable<CleaningRow>
              columns={columns}
              data={rows}
              rowKey={(row) => row.id}
              searchable
              searchPlaceholder="Cerca proprietà o cleaner..."
              emptyMessage="Nessun task di pulizia configurato per il portfolio."
            />
          </div>
        </div>

        <div className="space-y-6">
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Task che richiedono attenzione</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              {pendingTasks.length || inProgressTasks.length ? (
                [...pendingTasks, ...inProgressTasks].slice(0, 4).map((task) => {
                  const checklist = parseChecklist(task.checklist);
                  const completed = checklist.filter((item) => item.done).length;

                  return (
                    <article key={task.id} className="rounded-2xl border border-slate-100 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900">{task.property.name}</p>
                          <p className="text-slate-500">{task.cleaner?.user?.name ?? "Da assegnare"} · checkout {task.checkoutTime || "—"}</p>
                        </div>
                        <StatusBadge label={formatStatusLabel(task.status)} variant={statusVariants[task.status] ?? "neutral"} dot />
                      </div>
                      <p className="mt-3 rounded-2xl bg-slate-50 px-3 py-3">
                        Checklist completata {completed}/{checklist.length || 0}
                      </p>
                    </article>
                  );
                })
              ) : (
                <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50 px-4 py-6 text-emerald-700">
                  Nessuna criticità aperta: tutte le attività risultano chiuse o allineate.
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Copertura team</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              {cleaners.length ? (
                cleaners.map((cleaner) => (
                  <div key={cleaner.id} className="rounded-2xl bg-slate-50 p-4">
                    <p className="font-semibold text-slate-900">{cleaner.user.name ?? cleaner.user.email}</p>
                    <p className="mt-1">Rating {cleaner.rating.toFixed(1)} · {cleaner.totalCleanings} pulizie completate</p>
                    <p className="mt-2 text-xs text-slate-500">
                      Assegnazioni: {cleaner.assignments.map((assignment) => assignment.property.name).join(" · ")}
                    </p>
                  </div>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-slate-500">
                  Nessun cleaner assegnato alle proprietà di questo account.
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
