"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { EmptyState, ErrorState } from "@/components/ui-states";
import { Skeleton } from "@/components/ui";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/data";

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

function taskStatusLabel(status: string) {
  if (status === "completed") return "Completato";
  if (status === "photos_uploaded") return "Foto caricate";
  if (status === "in_progress") return "In corso";
  return "Da iniziare";
}

function taskStatusClass(status: string) {
  if (status === "completed") return "bg-emerald-50 text-emerald-700";
  if (status === "photos_uploaded") return "bg-sky-50 text-sky-700";
  if (status === "in_progress") return "bg-indigo-50 text-indigo-700";
  return "bg-amber-50 text-amber-700";
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error(`Impossibile leggere ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export default function CleanerPage() {
  const [tasks, setTasks] = useState<CleaningTaskView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);
  const { pushToast } = useToast();

  async function loadTasks() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/cleaning", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Impossibile caricare le attività di pulizia.");
      }

      const payload = (await response.json()) as CleaningTaskApi[];
      setTasks(payload.map(normalizeTask));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Errore inatteso.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadTasks();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const completedTasks = useMemo(
    () => tasks.filter((task) => task.checklist.every((item) => item.done)).length,
    [tasks]
  );

  async function persistTask(taskId: string, payload: Record<string, unknown>, successMessage?: string) {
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
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? "Salvataggio non riuscito.");
      }

      const updatedTask = normalizeTask((await response.json()) as CleaningTaskApi);
      setTasks((current) => current.map((task) => (task.id === updatedTask.id ? updatedTask : task)));
      if (successMessage) {
        pushToast({ title: successMessage, variant: "success" });
      }
    } catch (persistError) {
      const message = persistError instanceof Error ? persistError.message : "Errore inatteso.";
      setError(message);
      pushToast({ title: "Operazione non completata", description: message, variant: "error" });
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
    void persistTask(
      taskId,
      { status },
      status === "completed" ? "Task completato" : "Task aggiornato"
    );
  }

  async function handlePhotoUpload(taskId: string, files: FileList | null) {
    if (!files?.length) return;
    const task = tasks.find((entry) => entry.id === taskId);
    if (!task) return;

    try {
      const uploadedPhotos = (await Promise.all(Array.from(files).map(readFileAsDataUrl))).filter(Boolean);
      const nextPhotos = [...task.photos, ...uploadedPhotos];
      setTasks((current) =>
        current.map((entry) =>
          entry.id === taskId ? { ...entry, photos: nextPhotos, status: entry.status === "completed" ? entry.status : "photos_uploaded" } : entry
        )
      );
      await persistTask(taskId, { photos: nextPhotos, status: task.status === "completed" ? task.status : "photos_uploaded" }, "Foto salvate");
    } catch (uploadError) {
      pushToast({
        title: "Upload non riuscito",
        description: uploadError instanceof Error ? uploadError.message : "Riprova più tardi.",
        variant: "error",
      });
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-md space-y-6">
        <section className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-600 to-purple-600 p-6 text-white shadow-lg shadow-indigo-200">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-100">Cleaning mobile PWA</p>
          <h1 className="mt-3 text-3xl font-bold">Pulizie di oggi</h1>
          <p className="mt-2 text-sm text-indigo-100">
            {formatDate(new Date().toISOString())} · {tasks.length} task assegnati · {completedTasks} completati
          </p>
        </section>

        {error ? <ErrorState message={error} onRetry={() => void loadTasks()} /> : null}

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, index) => (
              <section key={index} className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="mt-3 h-8 w-2/3" />
                <Skeleton className="mt-2 h-4 w-full" />
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Skeleton className="h-20 rounded-2xl" />
                  <Skeleton className="h-20 rounded-2xl" />
                </div>
              </section>
            ))}
          </div>
        ) : null}

        {!loading && !tasks.length ? (
          <EmptyState
            icon="🧹"
            title="Nessuna pulizia pianificata"
            description="Tutte le attività sono già state completate oppure non ci sono checkout per oggi."
          />
        ) : null}

        <div className="space-y-4">
          {tasks.map((task) => {
            const doneCount = task.checklist.filter((item) => item.done).length;
            const isSaving = savingTaskId === task.id;

            return (
              <article key={task.id} className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm" aria-busy={isSaving}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-slate-500">{task.property.city}</p>
                    <h2 className="mt-1 text-xl font-semibold text-slate-900">{task.property.name}</h2>
                    <p className="mt-2 text-sm text-slate-500">{task.property.address}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${taskStatusClass(task.status)}`}>
                    {taskStatusLabel(task.status)}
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
                  {isSaving ? <span className="ml-2 font-medium">· Salvataggio in corso…</span> : null}
                </div>

                <div className="mt-4 space-y-3">
                  {task.checklist.map((item, index) => (
                    <button
                      key={`${task.id}-${item.task}`}
                      type="button"
                      onClick={() => handleToggleChecklist(task.id, index)}
                      disabled={isSaving}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-4 text-left text-base font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60 ${item.done ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}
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
                    disabled={isSaving}
                    className="min-h-12 rounded-2xl bg-indigo-600 px-4 py-4 text-base font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    {isSaving && task.status !== "completed" ? "Aggiorno…" : "Inizia task"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange(task.id, "completed")}
                    disabled={isSaving}
                    className="min-h-12 rounded-2xl border border-indigo-100 bg-white px-4 py-4 text-base font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    Chiudi attività
                  </button>
                </div>

                <div className="mt-4 rounded-3xl border border-dashed border-indigo-200 bg-indigo-50/40 p-5 text-sm text-slate-600">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900">Area upload foto</p>
                      <p className="mt-2">Scatta foto finali di cucina, bagno e camere per conferma qualitativa.</p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100">
                      {task.photos.length} foto
                    </span>
                  </div>
                  <label className="mt-4 inline-flex min-h-12 cursor-pointer items-center justify-center rounded-2xl bg-white px-4 py-3 font-semibold text-indigo-700 ring-1 ring-indigo-100 transition hover:bg-indigo-50 focus-within:ring-2 focus-within:ring-indigo-500">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={(event) => {
                        void handlePhotoUpload(task.id, event.target.files);
                        event.target.value = "";
                      }}
                    />
                    Aggiungi foto
                  </label>
                  {task.photos.length ? (
                    <div className="mt-4 grid grid-cols-3 gap-3">
                      {task.photos.slice(-6).map((photo, index) => (
                        <div key={`${task.id}-photo-${index}`} className="overflow-hidden rounded-2xl border border-indigo-100 bg-white">
                          <Image
                            src={photo}
                            alt={`Foto task ${task.property.name} ${index + 1}`}
                            width={160}
                            height={96}
                            unoptimized
                            className="h-24 w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
