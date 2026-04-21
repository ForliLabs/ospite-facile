"use client";

import { formatDate } from "@/lib/data";
import { useEffect, useMemo, useState } from "react";

type ChecklistItem = {
  task: string;
  done: boolean;
};

type CleaningTaskApi = {
  id: string;
  status: string;
  checkoutTime: string;
  checklist: string;
  photos: string;
  property: {
    id: string;
    name: string;
    address: string;
    city: string;
  };
  cleaner: {
    user: {
      name: string | null;
    } | null;
  } | null;
  updatedAt: string;
  completedAt: string | null;
};

type CleaningTaskView = Omit<CleaningTaskApi, "checklist" | "photos"> & {
  checklist: ChecklistItem[];
  photos: string[];
};

function parseChecklist(value: string): ChecklistItem[] {
  try {
    const parsed = JSON.parse(value || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      task: typeof item?.task === "string" ? item.task : "Attività",
      done: Boolean(item?.done),
    }));
  } catch {
    return [];
  }
}

function parsePhotos(value: string): string[] {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function normalizeTask(task: CleaningTaskApi): CleaningTaskView {
  return {
    ...task,
    checklist: parseChecklist(task.checklist),
    photos: parsePhotos(task.photos),
  };
}

export default function CleanerPage() {
  const [tasks, setTasks] = useState<CleaningTaskView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadTasks() {
      try {
        const response = await fetch("/api/cleaning", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("Impossibile caricare le attività di pulizia.");
        }

        const payload = (await response.json()) as CleaningTaskApi[];
        if (!cancelled) {
          setTasks(payload.map(normalizeTask));
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Errore inatteso.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadTasks();

    return () => {
      cancelled = true;
    };
  }, []);

  const completedTasks = useMemo(
    () => tasks.filter((task) => task.checklist.every((item) => item.done)).length,
    [tasks]
  );

  async function persistTask(taskId: string, payload: Record<string, unknown>) {
    setSavingTaskId(taskId);
    setError(null);

    try {
      const response = await fetch("/api/cleaning", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ taskId, ...payload }),
      });

      if (!response.ok) {
        throw new Error("Salvataggio non riuscito.");
      }

      const updatedTask = normalizeTask((await response.json()) as CleaningTaskApi);
      setTasks((current) => current.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
    } catch (persistError) {
      setError(persistError instanceof Error ? persistError.message : "Errore inatteso.");
    } finally {
      setSavingTaskId(null);
    }
  }

  function handleToggleChecklist(taskId: string, index: number) {
    const task = tasks.find((entry) => entry.id === taskId);
    if (!task) return;

    const updatedChecklist = task.checklist.map((item, itemIndex) =>
      itemIndex === index ? { ...item, done: !item.done } : item
    );
    const nextStatus = updatedChecklist.every((item) => item.done)
      ? "completed"
      : task.status === "pending"
        ? "in_progress"
        : task.status;

    setTasks((current) =>
      current.map((entry) =>
        entry.id === taskId ? { ...entry, checklist: updatedChecklist, status: nextStatus } : entry
      )
    );

    void persistTask(taskId, { checklist: updatedChecklist, status: nextStatus });
  }

  function handleStatusChange(taskId: string, status: string) {
    setTasks((current) =>
      current.map((entry) => (entry.id === taskId ? { ...entry, status } : entry))
    );
    void persistTask(taskId, { status });
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-md space-y-6">
        <section className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-600 to-purple-600 p-6 text-white shadow-lg shadow-indigo-200">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-100">Cleaning mobile PWA</p>
          <h1 className="mt-3 text-3xl font-bold">Pulizie di oggi</h1>
          <p className="mt-2 text-sm text-indigo-100">{formatDate(new Date().toISOString())} · {tasks.length} task assegnati · {completedTasks} completati</p>
        </section>

        {loading ? (
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 text-sm text-slate-500 shadow-sm">
            Caricamento attività in corso...
          </section>
        ) : null}

        {error ? (
          <section className="rounded-3xl border border-rose-100 bg-rose-50 p-6 text-sm text-rose-700 shadow-sm">
            {error}
          </section>
        ) : null}

        {!loading && !tasks.length ? (
          <section className="rounded-3xl border border-indigo-100 bg-white p-6 text-sm text-slate-500 shadow-sm">
            Nessuna pulizia pianificata per oggi.
          </section>
        ) : null}

        <div className="space-y-4">
          {tasks.map((task) => {
            const doneCount = task.checklist.filter((item) => item.done).length;

            return (
              <article key={task.id} className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-slate-500">{task.property.city}</p>
                    <h2 className="mt-1 text-xl font-semibold text-slate-900">{task.property.name}</h2>
                    <p className="mt-2 text-sm text-slate-500">{task.property.address}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${task.status === "completed" ? "bg-emerald-50 text-emerald-700" : task.status === "in_progress" ? "bg-indigo-50 text-indigo-700" : "bg-amber-50 text-amber-700"}`}>
                    {task.status === "completed" ? "Completato" : task.status === "in_progress" ? "In corso" : "Da iniziare"}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="text-slate-400">Checkout</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">{task.checkoutTime}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="text-slate-400">Cleaner</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">{task.cleaner?.user?.name ?? "Team operativo"}</p>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl bg-indigo-50/70 p-4 text-sm text-indigo-700">
                  Checklist completata: {doneCount}/{task.checklist.length}
                </div>

                <div className="mt-4 space-y-3">
                  {task.checklist.map((item, index) => (
                    <button
                      key={`${task.id}-${item.task}`}
                      type="button"
                      onClick={() => handleToggleChecklist(task.id, index)}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-4 text-left text-base font-medium transition ${item.done ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
                    >
                      <span>{item.task}</span>
                      <span className="text-sm">{item.done ? "Fatto" : "Segna"}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(task.id, "in_progress")}
                    disabled={savingTaskId === task.id}
                    className="min-h-12 rounded-2xl bg-indigo-600 px-4 py-4 text-base font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                  >
                    Inizia task
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange(task.id, "completed")}
                    disabled={savingTaskId === task.id}
                    className="min-h-12 rounded-2xl border border-indigo-100 bg-white px-4 py-4 text-base font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                  >
                    Chiudi attività
                  </button>
                </div>

                <div className="mt-4 rounded-3xl border border-dashed border-indigo-200 bg-indigo-50/40 p-5 text-sm text-slate-600">
                  <p className="font-medium text-slate-900">Area upload foto</p>
                  <p className="mt-2">Scatta foto finali di cucina, bagno e camere per conferma qualitativa.</p>
                  <button
                    type="button"
                    className="mt-4 min-h-12 rounded-2xl bg-white px-4 py-3 font-semibold text-indigo-700 ring-1 ring-indigo-100 transition hover:bg-indigo-50"
                  >
                    Aggiungi foto (placeholder)
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
