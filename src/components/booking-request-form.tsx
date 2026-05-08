"use client";

import { useMemo, useState } from "react";
import { FormField } from "@/components/ui";
import { useToast } from "@/components/ui/toast";

type BookingRequestFormProps = {
  slug: string;
  primaryColor: string;
  contactEmail: string;
  contactPhone: string;
};

type FormState = {
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
};

const INITIAL_FORM: FormState = {
  checkIn: "",
  checkOut: "",
  guests: 2,
  guestName: "",
  guestEmail: "",
  guestPhone: "",
};

export function BookingRequestForm({ slug, primaryColor, contactEmail, contactPhone }: BookingRequestFormProps) {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ totalAmount: number } | null>(null);
  const { pushToast } = useToast();

  const estimatedNights = useMemo(() => {
    if (!form.checkIn || !form.checkOut) return 0;
    const start = new Date(form.checkIn);
    const end = new Date(form.checkOut);
    const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return Number.isFinite(diff) && diff > 0 ? diff : 0;
  }, [form.checkIn, form.checkOut]);

  function updateField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function validateForm() {
    const nextErrors: Partial<Record<keyof FormState, string>> = {};

    if (!form.checkIn) nextErrors.checkIn = "Seleziona la data di check-in.";
    if (!form.checkOut) nextErrors.checkOut = "Seleziona la data di check-out.";
    if (form.checkIn && form.checkOut && form.checkOut <= form.checkIn) {
      nextErrors.checkOut = "Il check-out deve essere successivo al check-in.";
    }
    if (!form.guestName.trim()) nextErrors.guestName = "Inserisci nome e cognome.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guestEmail.trim())) {
      nextErrors.guestEmail = "Inserisci un indirizzo email valido.";
    }
    if (form.guests < 1) nextErrors.guests = "Inserisci almeno 1 ospite.";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateForm()) {
      pushToast({ title: "Controlla i dati inseriti", variant: "error" });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/booking-site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_inquiry", slug, ...form }),
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Richiesta non inviata.");
      }

      setSubmitted({ totalAmount: payload.totalAmount ?? 0 });
      setForm(INITIAL_FORM);
      pushToast({
        title: "Richiesta inviata",
        description: "Ti ricontatteremo con disponibilità e conferma in tempi rapidi.",
        variant: "success",
      });
    } catch (error) {
      pushToast({
        title: "Invio non riuscito",
        description: error instanceof Error ? error.message : "Riprova più tardi.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
      {submitted ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <p className="font-semibold">Richiesta ricevuta</p>
          <p className="mt-1">
            Preventivo indicativo inviato: <strong>€{submitted.totalAmount.toFixed(2)}</strong>. Ti risponderemo via email o telefono.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Check-in"
          type="date"
          value={form.checkIn}
          onChange={(event) => updateField("checkIn", event.target.value)}
          error={errors.checkIn}
          required
          min={new Date().toISOString().slice(0, 10)}
        />
        <FormField
          label="Check-out"
          type="date"
          value={form.checkOut}
          onChange={(event) => updateField("checkOut", event.target.value)}
          error={errors.checkOut}
          required
          min={form.checkIn || new Date().toISOString().slice(0, 10)}
        />
      </div>

      <FormField
        label="Numero ospiti"
        type="number"
        min={1}
        value={form.guests}
        onChange={(event) => updateField("guests", Number(event.target.value) || 1)}
        error={errors.guests}
        required
      />

      <FormField
        label="Nome e cognome"
        value={form.guestName}
        onChange={(event) => updateField("guestName", event.target.value)}
        error={errors.guestName}
        placeholder="Mario Rossi"
        autoComplete="name"
        required
      />

      <FormField
        label="Email"
        type="email"
        value={form.guestEmail}
        onChange={(event) => updateField("guestEmail", event.target.value)}
        error={errors.guestEmail}
        hint={contactEmail ? `Risponderemo a ${contactEmail}` : "Ti invieremo conferma e dettagli della richiesta."}
        autoComplete="email"
        required
      />

      <FormField
        label="Telefono"
        type="tel"
        value={form.guestPhone}
        onChange={(event) => updateField("guestPhone", event.target.value)}
        error={errors.guestPhone}
        hint={contactPhone ? `Contatto rapido: ${contactPhone}` : "Facoltativo, utile per richieste urgenti."}
        autoComplete="tel"
      />

      <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <p className="font-medium text-slate-900">Cosa succede dopo</p>
        <p className="mt-1">
          Confermeremo disponibilità, preventivo finale e istruzioni di pagamento. {estimatedNights > 0 ? `Soggiorno selezionato: ${estimatedNights} notti.` : "Seleziona le date per stimare il soggiorno."}
        </p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-2xl px-4 py-4 text-base font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        style={{ backgroundColor: primaryColor }}
      >
        {submitting ? "Invio richiesta..." : "Richiedi disponibilità"}
      </button>
    </form>
  );
}
