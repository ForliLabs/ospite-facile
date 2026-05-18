"use client";

import { FormField } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

interface PropertyFormData {
  name: string;
  address: string;
  city: string;
  province: string;
  description: string;
  status: string;
  nightlyRate: number;
  minNights: number;
  cleaningFee: number;
}

interface PropertyFormProps {
  mode: "create" | "edit";
  initialData?: Partial<PropertyFormData>;
  propertyId?: string;
}

const statusOptions = [
  { value: "libero", label: "Libero" },
  { value: "occupato", label: "Occupato" },
  { value: "pulizia", label: "In pulizia" },
];

function validateClient(payload: Record<string, unknown>): Record<string, string> {
  const fieldErrors: Record<string, string> = {};

  const name = payload.name as string;
  if (!name || name.length < 2) {
    fieldErrors.name = "Il nome deve contenere almeno 2 caratteri";
  } else if (name.length > 120) {
    fieldErrors.name = "Il nome non può superare i 120 caratteri";
  }

  const address = payload.address as string;
  if (!address || address.length < 5) {
    fieldErrors.address = "L'indirizzo deve contenere almeno 5 caratteri";
  }

  const city = payload.city as string;
  if (!city || city.length < 2) {
    fieldErrors.city = "La città deve contenere almeno 2 caratteri";
  }

  const province = payload.province as string;
  if (!province || province.length < 2) {
    fieldErrors.province = "La provincia deve contenere almeno 2 caratteri";
  } else if (province.length > 4) {
    fieldErrors.province = "La provincia deve essere una sigla (es. FC, BO)";
  }

  const nightlyRate = payload.nightlyRate as number;
  if (nightlyRate !== undefined && nightlyRate < 0) {
    fieldErrors.nightlyRate = "La tariffa non può essere negativa";
  }

  const cleaningFee = payload.cleaningFee as number;
  if (cleaningFee !== undefined && cleaningFee < 0) {
    fieldErrors.cleaningFee = "Il costo pulizia non può essere negativo";
  }

  const minNights = payload.minNights as number;
  if (minNights !== undefined && (minNights < 1 || minNights > 365)) {
    fieldErrors.minNights = "Le notti minime devono essere tra 1 e 365";
  }

  return fieldErrors;
}

export function PropertyForm({ mode, initialData, propertyId }: PropertyFormProps) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const { confirmDiscard } = useUnsavedChanges(dirty);

  function handleFieldChange() {
    if (!dirty) setDirty(true);
  }

  function handleFieldBlur(e: React.FocusEvent<HTMLFormElement>) {
    const target = e.target as unknown as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
    const fieldName = target.name;
    if (!fieldName) return;

    const formData = new FormData(formRef.current!);
    const fullPayload: Record<string, unknown> = {
      name: formData.get("name"),
      address: formData.get("address"),
      city: formData.get("city"),
      province: formData.get("province"),
      description: formData.get("description") || "",
      status: formData.get("status") || "libero",
      nightlyRate: Number(formData.get("nightlyRate")) || 0,
      minNights: Number(formData.get("minNights")) || 1,
      cleaningFee: Number(formData.get("cleaningFee")) || 0,
    };
    const allErrors = validateClient(fullPayload);

    setErrors((prev) => {
      const next = { ...prev };
      if (allErrors[fieldName]) {
        next[fieldName] = allErrors[fieldName];
      } else {
        delete next[fieldName];
      }
      return next;
    });
  }

  function handleCancel() {
    if (!confirmDiscard()) return;
    router.back();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setServerError(null);
    setErrors({});

    const formData = new FormData(e.currentTarget);
    const payload: Record<string, unknown> = {
      name: formData.get("name"),
      address: formData.get("address"),
      city: formData.get("city"),
      province: formData.get("province"),
      description: formData.get("description") || "",
      status: formData.get("status") || "libero",
      nightlyRate: Number(formData.get("nightlyRate")) || 0,
      minNights: Number(formData.get("minNights")) || 1,
      cleaningFee: Number(formData.get("cleaningFee")) || 0,
    };

    // Client-side validation
    const clientErrors = validateClient(payload);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setSubmitting(false);
      return;
    }

    const url = mode === "edit" ? `/api/properties/${propertyId}` : "/api/properties";
    const method = mode === "edit" ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Errore sconosciuto" }));
        if (data.details) {
          const fieldErrors: Record<string, string> = {};
          for (const detail of data.details as string[]) {
            const match = detail.match(/^data\.(\w+)\s/);
            if (match) fieldErrors[match[1]] = detail;
            else setServerError(detail);
          }
          setErrors(fieldErrors);
        } else {
          setServerError(data.error || "Errore durante il salvataggio");
        }
        return;
      }

      pushToast({
        title: mode === "edit" ? "Proprietà aggiornata" : "Proprietà creata",
        description: mode === "edit"
          ? "Le modifiche sono state salvate con successo."
          : "La nuova proprietà è stata aggiunta al portfolio.",
        variant: "success",
      });

      setDirty(false);
      router.push("/dashboard/properties");
      router.refresh();
    } catch {
      setServerError("Errore di connessione");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} onChange={handleFieldChange} onBlur={handleFieldBlur} className="space-y-6">
      {serverError && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {serverError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Nome proprietà"
          name="name"
          required
          defaultValue={initialData?.name}
          error={errors.name}
          placeholder="Appartamento Centro Storico"
        />
        <FormField
          label="Indirizzo"
          name="address"
          required
          defaultValue={initialData?.address}
          error={errors.address}
          placeholder="Via delle Torri 18"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          label="Città"
          name="city"
          required
          defaultValue={initialData?.city}
          error={errors.city}
          placeholder="Forlì"
        />
        <FormField
          label="Provincia"
          name="province"
          required
          defaultValue={initialData?.province}
          error={errors.province}
          placeholder="FC"
        />
        <FormField
          label="Stato"
          name="status"
          type="select"
          options={statusOptions}
          defaultValue={initialData?.status ?? "libero"}
        />
      </div>

      <FormField
        label="Descrizione"
        name="description"
        type="textarea"
        rows={3}
        defaultValue={initialData?.description}
        error={errors.description}
        placeholder="Descrizione della proprietà..."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField
          label="Tariffa notte (€)"
          name="nightlyRate"
          type="number"
          defaultValue={initialData?.nightlyRate ?? 0}
          error={errors.nightlyRate}
        />
        <FormField
          label="Notti minime"
          name="minNights"
          type="number"
          defaultValue={initialData?.minNights ?? 1}
          error={errors.minNights}
        />
        <FormField
          label="Costo pulizia (€)"
          name="cleaningFee"
          type="number"
          defaultValue={initialData?.cleaningFee ?? 0}
          error={errors.cleaningFee}
        />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {submitting ? "Salvataggio..." : mode === "edit" ? "Aggiorna proprietà" : "Crea proprietà"}
        </button>
        <button
          type="button"
          onClick={handleCancel}
          className="rounded-full border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Annulla
        </button>
      </div>
    </form>
  );
}
