"use client";

import { useMemo, useState } from "react";
import { FormField, StatusBadge } from "@/components/ui";
import { useToast } from "@/components/ui/toast";

type PortalDocumentSummary = {
  id: string;
  type: string;
  status: string;
  createdAt: string;
};

type UploadResult = {
  validation: {
    valid: boolean;
    errors: string[];
    warnings: string[];
  };
  retention: {
    retentionEndDate: string;
    daysRemaining: number;
  };
  alloggiatiReady: boolean;
};

const documentTypeLabels: Record<string, string> = {
  passport: "Passaporto",
  id_card: "Carta d'identità",
  driving_license: "Patente",
};

const statusLabels: Record<string, { label: string; variant: "neutral" | "warning" | "success" | "error" }> = {
  pending: { label: "In verifica", variant: "warning" },
  verified: { label: "Verificato", variant: "success" },
  rejected: { label: "Da correggere", variant: "error" },
};

async function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("Impossibile leggere il file selezionato."));
    };
    reader.onerror = () => reject(new Error("Errore durante la lettura del file."));
    reader.readAsDataURL(file);
  });
}

export function PortalDocumentUploader({
  token,
  defaultGuestName,
  initialDocuments,
}: {
  token: string;
  defaultGuestName: string;
  initialDocuments: PortalDocumentSummary[];
}) {
  const [documents, setDocuments] = useState(initialDocuments);
  const [documentType, setDocumentType] = useState("id_card");
  const [guestName, setGuestName] = useState(defaultGuestName);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const { pushToast } = useToast();

  const documentsSorted = useMemo(
    () => [...documents].sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()),
    [documents]
  );

  async function handleUpload() {
    if (!selectedFile) {
      pushToast({ title: "Seleziona un file", description: "Carica una foto o scansione del documento.", variant: "error" });
      return;
    }

    setUploading(true);
    try {
      const imageData = await fileToDataUrl(selectedFile);
      const response = await fetch("/api/portal/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          documentType,
          guestName,
          fileName: selectedFile.name,
          imageData,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error ?? "Impossibile caricare il documento.");
      }

      setDocuments((prev) => [payload.document as PortalDocumentSummary, ...prev]);
      setResult(payload as UploadResult);
      setSelectedFile(null);
      pushToast({
        title: "Documento inviato",
        description: payload.document.status === "rejected" ? "Controlla gli errori emersi nella verifica automatica." : "Il documento è stato ricevuto ed è in verifica.",
        variant: payload.document.status === "rejected" ? "error" : "success",
      });
    } catch (uploadError) {
      pushToast({
        title: "Upload non riuscito",
        description: uploadError instanceof Error ? uploadError.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm font-medium text-slate-700">Documenti già inviati</p>
        <div className="mt-3 space-y-2">
          {documentsSorted.length ? documentsSorted.map((document) => {
            const status = statusLabels[document.status] ?? { label: document.status, variant: "neutral" as const };
            return (
              <div key={document.id} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{documentTypeLabels[document.type] ?? document.type}</p>
                  <p className="text-xs text-slate-500">Caricato il {new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(document.createdAt))}</p>
                </div>
                <StatusBadge label={status.label} variant={status.variant} />
              </div>
            );
          }) : (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              Nessun documento inviato ancora. Puoi caricarlo subito qui sotto.
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label="Tipo documento"
          type="select"
          value={documentType}
          onChange={(event) => setDocumentType(event.target.value)}
          options={[
            { value: "id_card", label: "Carta d'identità" },
            { value: "passport", label: "Passaporto" },
            { value: "driving_license", label: "Patente" },
          ]}
        />
        <FormField
          label="Nome ospite"
          value={guestName}
          onChange={(event) => setGuestName(event.target.value)}
          hint="Indica l'ospite a cui appartiene il documento se siete in più persone."
        />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <label htmlFor="portal-document-upload" className="block text-sm font-medium text-slate-700">
          Foto o scansione del documento
        </label>
        <input
          id="portal-document-upload"
          type="file"
          accept="image/*,.pdf"
          onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
          className="mt-2 block w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700 file:mr-4 file:rounded-full file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700"
        />
        <p className="mt-2 text-xs text-slate-500">Massimo consigliato: 5 MB. Il documento viene salvato in modo protetto e usato solo per gli adempimenti del soggiorno.</p>
        {selectedFile ? <p className="mt-2 text-xs font-medium text-slate-600">Pronto per l'invio: {selectedFile.name}</p> : null}
      </div>

      <button
        type="button"
        onClick={() => void handleUpload()}
        disabled={uploading}
        className="rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {uploading ? "Invio documento…" : "Carica documento"}
      </button>

      {result ? (
        <div className={`rounded-2xl border p-4 ${result.validation.errors.length ? "border-rose-200 bg-rose-50" : "border-emerald-200 bg-emerald-50"}`}>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              label={result.validation.errors.length ? "Serve revisione" : "Documento ricevuto"}
              variant={result.validation.errors.length ? "error" : "success"}
            />
            <StatusBadge label={result.alloggiatiReady ? "Prefill Alloggiati pronto" : "Controllo dati richiesto"} variant={result.alloggiatiReady ? "info" : "warning"} />
          </div>
          {result.validation.errors.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-rose-700">
              {result.validation.errors.map((error) => <li key={error}>{error}</li>)}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-emerald-700">Il documento è stato acquisito. L'host completerà la verifica finale se necessario.</p>
          )}
          {result.validation.warnings.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-amber-700">
              {result.validation.warnings.map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          ) : null}
          <p className="mt-3 text-xs text-slate-500">Conservazione fino al {new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(result.retention.retentionEndDate))} secondo il periodo di retention configurato.</p>
        </div>
      ) : null}
    </div>
  );
}
