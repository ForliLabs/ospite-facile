"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

interface PropertyDeleteButtonProps {
  propertyId: string;
  propertyName: string;
}

export function PropertyDeleteButton({ propertyId, propertyName }: PropertyDeleteButtonProps) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/properties/${propertyId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Errore sconosciuto" }));
        pushToast({
          title: "Eliminazione fallita",
          description: data.error || "Non è stato possibile eliminare la proprietà.",
          variant: "error",
        });
        return;
      }

      pushToast({
        title: "Proprietà eliminata",
        description: `"${propertyName}" è stata rimossa dal portfolio.`,
        variant: "success",
      });

      router.push("/dashboard/properties");
      router.refresh();
    } catch {
      pushToast({
        title: "Errore di connessione",
        description: "Verifica la connessione e riprova.",
        variant: "error",
      });
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className="rounded-full border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
      >
        Elimina
      </button>
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Conferma eliminazione"
        description={`Vuoi eliminare definitivamente "${propertyName}"? Tutte le prenotazioni, pulizie e dati associati verranno rimossi.`}
        size="sm"
      >
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setConfirmOpen(false)}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Annulla
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
          >
            {deleting ? "Eliminazione..." : "Elimina proprietà"}
          </button>
        </div>
      </Modal>
    </>
  );
}
