"use client";

import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { FormField } from "@/components/ui";
import { DateRangeHint } from "@/components/ui/date-range-hint";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/format";

type PricingData = {
  nightlyRate: number;
  weekendRate: number;
  cleaningFee: number;
  minNights: number;
};

type BookingRequestFormProps = {
  slug: string;
  primaryColor: string;
  contactEmail: string;
  contactPhone: string;
  pricing?: PricingData;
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

/** Determine weekend by parsing the YYYY-MM-DD string directly (timezone-safe). */
function isWeekend(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 || day === 5 || day === 6; // Fri, Sat, Sun
}

function GuestStepper({
  value,
  onChange,
  min = 1,
  max = 20,
  error,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-slate-700">
        Numero ospiti<span className="ml-0.5 text-rose-500">*</span>
      </label>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          aria-label="Riduci ospiti"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span
          className="min-w-[3rem] text-center text-lg font-semibold text-slate-900 tabular-nums"
          aria-live="polite"
          aria-atomic="true"
        >
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          aria-label="Aggiungi ospiti"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {error ? <p role="alert" className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}

function PriceBreakdown({
  pricing,
  checkIn,
  checkOut,
}: {
  pricing: PricingData;
  checkIn: string;
  checkOut: string;
}) {
  const breakdown = useMemo(() => {
    if (!checkIn || !checkOut) return null;
    const [sy, sm, sd] = checkIn.split("-").map(Number);
    const [ey, em, ed] = checkOut.split("-").map(Number);
    const start = new Date(sy, sm - 1, sd);
    const end = new Date(ey, em - 1, ed);
    const totalMs = end.getTime() - start.getTime();
    const totalNights = Math.round(totalMs / (1000 * 60 * 60 * 24));
    if (totalNights <= 0) return null;

    let weekdayNights = 0;
    let weekendNights = 0;
    for (let i = 0; i < totalNights; i++) {
      const d = new Date(sy, sm - 1, sd + i);
      const pad = (n: number) => String(n).padStart(2, "0");
      const dateStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      if (isWeekend(dateStr)) {
        weekendNights++;
      } else {
        weekdayNights++;
      }
    }

    const weekdayTotal = weekdayNights * pricing.nightlyRate;
    const weekendTotal = weekendNights * pricing.weekendRate;
    const subtotal = weekdayTotal + weekendTotal;
    const total = subtotal + pricing.cleaningFee;

    return {
      totalNights,
      weekdayNights,
      weekendNights,
      weekdayTotal,
      weekendTotal,
      cleaningFee: pricing.cleaningFee,
      total,
    };
  }, [checkIn, checkOut, pricing]);

  if (!breakdown) return null;

  return (
    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 px-4 py-4 text-sm" role="region" aria-label="Riepilogo prezzo stimato">
      <p className="font-semibold text-slate-900">Stima prezzo</p>
      <div className="mt-3 space-y-2 text-slate-600">
        {breakdown.weekdayNights > 0 && (
          <div className="flex items-center justify-between">
            <span>{breakdown.weekdayNights} {breakdown.weekdayNights === 1 ? "notte feriale" : "notti feriali"} × {formatCurrency(pricing.nightlyRate)}</span>
            <span className="font-medium text-slate-800">{formatCurrency(breakdown.weekdayTotal)}</span>
          </div>
        )}
        {breakdown.weekendNights > 0 && (
          <div className="flex items-center justify-between">
            <span>{breakdown.weekendNights} {breakdown.weekendNights === 1 ? "notte weekend" : "notti weekend"} × {formatCurrency(pricing.weekendRate)}</span>
            <span className="font-medium text-slate-800">{formatCurrency(breakdown.weekendTotal)}</span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span>Pulizia finale</span>
          <span className="font-medium text-slate-800">{formatCurrency(breakdown.cleaningFee)}</span>
        </div>
        <div className="flex items-center justify-between border-t border-indigo-200 pt-2">
          <span className="font-semibold text-slate-900">Totale stimato</span>
          <span className="text-base font-bold text-indigo-700">{formatCurrency(breakdown.total)}</span>
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-400">Il prezzo finale sarà confermato dal team dopo verifica disponibilità.</p>
    </div>
  );
}

export function BookingRequestForm({ slug, primaryColor, contactEmail, contactPhone, pricing }: BookingRequestFormProps) {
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
    if (pricing && form.checkIn && form.checkOut && form.checkOut > form.checkIn) {
      const start = new Date(form.checkIn);
      const end = new Date(form.checkOut);
      const nights = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      if (nights < pricing.minNights) {
        nextErrors.checkOut = `Soggiorno minimo: ${pricing.minNights} notti.`;
      }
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
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-5 text-sm text-emerald-800">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-200 text-lg">✓</span>
              <div>
                <p className="text-base font-semibold">Richiesta inviata con successo!</p>
                <p className="mt-1 text-emerald-700">
                  Preventivo indicativo: <strong>€{submitted.totalAmount.toFixed(2)}</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 px-5 py-4 text-sm text-slate-600">
            <p className="font-semibold text-slate-900">Prossimi passi</p>
            <ol className="mt-3 list-inside list-decimal space-y-2">
              <li>Riceverai una <strong>email di conferma</strong> entro pochi minuti.</li>
              <li>Il team verificherà la <strong>disponibilità</strong> e ti invierà il preventivo definitivo entro <strong>24 ore</strong>.</li>
              <li>Una volta confermato, riceverai le <strong>istruzioni per il pagamento</strong> e i dettagli del check-in.</li>
            </ol>
          </div>

          {contactEmail && (
            <p className="text-center text-xs text-slate-500">
              Hai domande? Scrivi a <a href={`mailto:${contactEmail}`} className="font-medium text-indigo-600 hover:underline">{contactEmail}</a>
              {contactPhone ? <> o chiama <a href={`tel:${contactPhone}`} className="font-medium text-indigo-600 hover:underline">{contactPhone}</a></> : null}
            </p>
          )}

          <button
            type="button"
            onClick={() => setSubmitted(null)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Invia un&apos;altra richiesta
          </button>
        </div>
      ) : null}

      {!submitted && (
        <>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Check-in"
          type="date"
          value={form.checkIn}
          onChange={(event) => updateField("checkIn", event.target.value)}
          error={errors.checkIn}
          required
          min={new Date().toISOString().slice(0, 10)}
          hint={pricing && pricing.minNights > 1 ? `Soggiorno minimo: ${pricing.minNights} notti` : undefined}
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
        <DateRangeHint
          startDate={form.checkIn}
          endDate={form.checkOut}
          minNights={pricing?.minNights}
        />
      </div>

      <GuestStepper
        value={form.guests}
        onChange={(v) => updateField("guests", v)}
        min={1}
        max={20}
        error={errors.guests}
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

      {pricing && (
        <PriceBreakdown pricing={pricing} checkIn={form.checkIn} checkOut={form.checkOut} />
      )}

      <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <p className="font-medium text-slate-900">Cosa succede dopo</p>
        <p className="mt-1">
          Confermeremo disponibilità, preventivo finale e istruzioni di pagamento. {estimatedNights > 0 ? `Soggiorno selezionato: ${estimatedNights} notti.` : "Seleziona le date per stimare il soggiorno."}
        </p>
      </div>

      <SubmitButton
        loading={submitting}
        loadingText="Invio richiesta…"
        className="py-4 text-base"
        style={{ backgroundColor: primaryColor }}
      >
        Richiedi disponibilità
      </SubmitButton>
        </>
      )}
    </form>
  );
}
