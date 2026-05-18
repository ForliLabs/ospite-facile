"use client";

import { FormField } from "@/components/ui/form-field";
import { DateRangeHint } from "@/components/ui/date-range-hint";
import { useToast } from "@/components/ui/toast";
import { useUnsavedChanges } from "@/lib/use-unsaved-changes";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

interface BookingFormData {
  propertyId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  startDate: string;
  endDate: string;
  channel: string;
  guests: number;
  totalAmount: number;
  notes: string;
}

interface PropertyOption {
  id: string;
  name: string;
}

interface BookingFormProps {
  mode: "create" | "edit";
  initialData?: Partial<BookingFormData>;
  bookingId?: string;
  properties: PropertyOption[];
  /** Pre-select a property and hide the selector */
  fixedPropertyId?: string;
  /** URL to redirect to after successful save */
  returnTo?: string;
}

const channelOptions = [
  { value: "Airbnb", label: "Airbnb" },
  { value: "Booking.com", label: "Booking.com" },
  { value: "Vrbo", label: "Vrbo" },
  { value: "Diretto", label: "Diretto" },
  { value: "Altro", label: "Altro" },
];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function BookingForm({
  mode,
  initialData,
  bookingId,
  properties,
  fixedPropertyId,
  returnTo,
}: BookingFormProps) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const { confirmDiscard } = useUnsavedChanges(dirty);
  const [dateRange, setDateRange] = useState({
    start: initialData?.startDate ?? todayISO(),
    end: initialData?.endDate ?? "",
  });

  const effectivePropertyId = fixedPropertyId ?? initialData?.propertyId;

  function handleFieldChange() {
    if (!dirty) setDirty(true);
  }

  function handleFieldBlur(e: React.FocusEvent<HTMLFormElement>) {
    const target = e.target as unknown as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
    const fieldName = target.name;
    if (!fieldName) return;

    const formData = new FormData(formRef.current!);
    const fullPayload: Record<string, unknown> = {
      propertyId: fixedPropertyId || formData.get("propertyId"),
      guestName: formData.get("guestName"),
      guestEmail: formData.get("guestEmail") || undefined,
      guestPhone: formData.get("guestPhone") || undefined,
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      channel: formData.get("channel"),
      guests: Number(formData.get("guests")) || 0,
      totalAmount: Number(formData.get("totalAmount")) || 0,
      notes: formData.get("notes") || "",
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

    // Sync dateRange shadow state from DOM truth on blur to keep DateRangeHint accurate
    if (fieldName === "startDate" || fieldName === "endDate") {
      const domValue = (formData.get(fieldName) as string) ?? "";
      setDateRange((prev) => ({ ...prev, [fieldName === "startDate" ? "start" : "end"]: domValue }));
    }
  }

  function handleCancel() {
    if (!confirmDiscard()) return;
    router.back();
  }

  function validateClient(payload: Record<string, unknown>): Record<string, string> {
    const fieldErrors: Record<string, string> = {};

    if (!payload.propertyId) {
      fieldErrors.propertyId = "Seleziona una proprietà";
    }
    if (!payload.guestName || (payload.guestName as string).length < 2) {
      fieldErrors.guestName = "Il nome ospite deve contenere almeno 2 caratteri";
    }
    if (!payload.startDate) {
      fieldErrors.startDate = "La data di check-in è obbligatoria";
    }
    if (!payload.endDate) {
      fieldErrors.endDate = "La data di check-out è obbligatoria";
    }
    if (payload.startDate && payload.endDate && (payload.startDate as string) >= (payload.endDate as string)) {
      fieldErrors.endDate = "Il check-out deve essere successivo al check-in";
    }
    if (!payload.channel) {
      fieldErrors.channel = "Seleziona un canale di prenotazione";
    }
    if (!payload.guests || (payload.guests as number) < 1) {
      fieldErrors.guests = "Inserisci almeno 1 ospite";
    }
    if (payload.guestEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.guestEmail as string)) {
      fieldErrors.guestEmail = "Indirizzo email non valido";
    }

    return fieldErrors;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setServerError(null);
    setErrors({});

    const formData = new FormData(e.currentTarget);
    const payload: Record<string, unknown> = {
      propertyId: fixedPropertyId || formData.get("propertyId"),
      guestName: formData.get("guestName"),
      guestEmail: formData.get("guestEmail") || undefined,
      guestPhone: formData.get("guestPhone") || undefined,
      startDate: formData.get("startDate"),
      endDate: formData.get("endDate"),
      channel: formData.get("channel"),
      guests: Number(formData.get("guests")) || 0,
      totalAmount: Number(formData.get("totalAmount")) || 0,
      notes: formData.get("notes") || "",
    };

    // Client-side validation
    const clientErrors = validateClient(payload);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setSubmitting(false);
      return;
    }

    const url = mode === "edit" ? `/api/bookings/${bookingId}` : "/api/bookings";
    const method = mode === "edit" ? "PATCH" : "POST";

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
        title: mode === "edit" ? "Prenotazione aggiornata" : "Prenotazione creata",
        description: mode === "edit"
          ? "Le modifiche sono state salvate con successo."
          : "La nuova prenotazione è stata registrata nel sistema.",
        variant: "success",
      });

      setDirty(false);
      const destination = returnTo ?? "/dashboard/bookings";
      router.push(destination);
      router.refresh();
    } catch {
      setServerError("Errore di connessione al server");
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

      {!fixedPropertyId && (
        <FormField
          label="Proprietà"
          name="propertyId"
          type="select"
          required
          options={properties.map((p) => ({ value: p.id, label: p.name }))}
          defaultValue={effectivePropertyId}
          error={errors.propertyId}
        >
          <option value="">— Seleziona proprietà —</option>
        </FormField>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Nome ospite"
          name="guestName"
          required
          defaultValue={initialData?.guestName}
          error={errors.guestName}
          placeholder="Mario Rossi"
        />
        <FormField
          label="Canale"
          name="channel"
          type="select"
          required
          options={channelOptions}
          defaultValue={initialData?.channel ?? "Airbnb"}
          error={errors.channel}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Email ospite"
          name="guestEmail"
          type="email"
          defaultValue={initialData?.guestEmail}
          error={errors.guestEmail}
          placeholder="mario@example.com"
        />
        <FormField
          label="Telefono ospite"
          name="guestPhone"
          type="tel"
          defaultValue={initialData?.guestPhone}
          error={errors.guestPhone}
          placeholder="+39 333 1234567"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Check-in"
          name="startDate"
          type="date"
          required
          defaultValue={initialData?.startDate ?? todayISO()}
          error={errors.startDate}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setDateRange((prev) => ({ ...prev, start: e.target.value }))
          }
        />
        <FormField
          label="Check-out"
          name="endDate"
          type="date"
          required
          defaultValue={initialData?.endDate}
          error={errors.endDate}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            setDateRange((prev) => ({ ...prev, end: e.target.value }))
          }
        />
        <DateRangeHint
          startDate={dateRange.start}
          endDate={dateRange.end}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Numero ospiti"
          name="guests"
          type="number"
          required
          min={1}
          max={30}
          defaultValue={initialData?.guests ?? 2}
          error={errors.guests}
        />
        <FormField
          label="Importo totale (€)"
          name="totalAmount"
          type="number"
          min={0}
          step={0.01}
          defaultValue={initialData?.totalAmount ?? 0}
          error={errors.totalAmount}
          hint="Facoltativo: importo totale del soggiorno"
        />
      </div>

      <FormField
        label="Note"
        name="notes"
        type="textarea"
        rows={3}
        defaultValue={initialData?.notes}
        error={errors.notes}
        placeholder="Arrivo previsto dopo le 18, necessità di culla..."
      />

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {submitting
            ? "Salvataggio..."
            : mode === "edit"
              ? "Aggiorna prenotazione"
              : "Crea prenotazione"}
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
