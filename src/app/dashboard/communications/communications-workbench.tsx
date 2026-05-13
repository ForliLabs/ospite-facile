"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/ui-states";
import { useToast } from "@/components/ui/toast";

export type BookingOption = {
  id: string;
  guestName: string;
  propertyName: string;
  startDate: string;
  endDate: string;
  checkInTime: string;
  checkOutTime: string;
};

const channelOptions = [
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "in_app", label: "In-app" },
] as const;

const triggerOptions = [
  { value: "manual", label: "Messaggio manuale" },
  { value: "pre_arrival_48h", label: "Pre-arrivo 48h" },
  { value: "check_in_day", label: "Giorno check-in" },
  { value: "mid_stay", label: "Metà soggiorno" },
  { value: "checkout_reminder", label: "Promemoria checkout" },
] as const;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

export interface CommunicationsWorkbenchProps {
  bookings: BookingOption[];
}

export function CommunicationsWorkbench({ bookings }: CommunicationsWorkbenchProps) {
  const [bookingId, setBookingId] = useState(bookings[0]?.id ?? "");
  const [channel, setChannel] = useState<(typeof channelOptions)[number]["value"]>("email");
  const [trigger, setTrigger] = useState<(typeof triggerOptions)[number]["value"]>("manual");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const selectedBooking = useMemo(
    () => bookings.find((booking) => booking.id === bookingId) ?? bookings[0] ?? null,
    [bookingId, bookings]
  );
  const router = useRouter();
  const { pushToast } = useToast();

  function fillTemplate(templateKey: "arrival" | "support" | "checkout") {
    if (!selectedBooking) return;

    if (templateKey === "arrival") {
      setMessage(
        `Ciao ${selectedBooking.guestName}, ti confermo il check-in per ${formatDate(selectedBooking.startDate)} alle ${selectedBooking.checkInTime} presso ${selectedBooking.propertyName}. Se hai bisogno di assistenza o arrivi in anticipo, rispondi pure a questo messaggio.`
      );
      return;
    }

    if (templateKey === "support") {
      setMessage(
        `Ciao ${selectedBooking.guestName}, come sta andando il soggiorno a ${selectedBooking.propertyName}? Se ti serve supporto per Wi‑Fi, parcheggio o servizi extra siamo qui per aiutarti.`
      );
      return;
    }

    setMessage(
      `Ciao ${selectedBooking.guestName}, ti ricordo che il checkout da ${selectedBooking.propertyName} è previsto per ${formatDate(selectedBooking.endDate)} entro le ${selectedBooking.checkOutTime}. Se vuoi richiedere un late checkout, faccelo sapere appena possibile.`
    );
  }

  async function handleSubmit() {
    if (!selectedBooking) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/communications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookingId: selectedBooking.id,
          channel,
          trigger: trigger === "manual" ? undefined : trigger,
          message,
        }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error ?? "Invio non riuscito.");
      }

      setMessage("");
      pushToast({
        title: "Messaggio inviato",
        description: `${selectedBooking.guestName} vedrà l'aggiornamento nel canale ${channel}.`,
        variant: "success",
      });
      router.refresh();
    } catch (error) {
      pushToast({
        title: "Invio non riuscito",
        description: error instanceof Error ? error.message : "Riprova tra qualche secondo.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (!bookings.length) {
    return (
      <EmptyState
        icon="💬"
        title="Nessun soggiorno imminente"
        description="Le prenotazioni future appariranno qui per permetterti di inviare aggiornamenti manuali e messaggi di recupero servizio."
      />
    );
  }

  return (
    <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Invio manuale assistito</h2>
          <p className="text-sm text-slate-500">
            Invia un messaggio di recupero, promemoria o supporto senza uscire dal workflow comunicazioni.
          </p>
        </div>
        {selectedBooking ? (
          <p className="text-sm text-slate-500">
            Prossimo soggiorno: {selectedBooking.guestName} · {formatDate(selectedBooking.startDate)} → {formatDate(selectedBooking.endDate)}
          </p>
        ) : null}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Prenotazione
            <select
              value={bookingId}
              onChange={(event) => setBookingId(event.target.value)}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-3 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              {bookings.map((booking) => (
                <option key={booking.id} value={booking.id}>
                  {booking.guestName} · {booking.propertyName} · {formatDate(booking.startDate)}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Canale
              <select
                value={channel}
                onChange={(event) => setChannel(event.target.value as (typeof channelOptions)[number]["value"])}
                className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-3 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                {channelOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium text-slate-700">
              Motivo
              <select
                value={trigger}
                onChange={(event) => setTrigger(event.target.value as (typeof triggerOptions)[number]["value"])}
                className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-3 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                {triggerOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            <p className="font-medium text-slate-900">Scorciatoie operative</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <QuickFillButton label="Promemoria arrivo" onClick={() => fillTemplate("arrival")} />
              <QuickFillButton label="Check soggiorno" onClick={() => fillTemplate("support")} />
              <QuickFillButton label="Reminder checkout" onClick={() => fillTemplate("checkout")} />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            Messaggio
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={8}
              placeholder={selectedBooking ? `Scrivi un aggiornamento per ${selectedBooking.guestName}...` : "Scrivi il messaggio..."}
              className="mt-1 w-full rounded-2xl border border-slate-200 px-3 py-3 text-sm text-slate-700 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Usa questo invio per gestire eccezioni, late check-in o follow-up senza uscire dalla dashboard.
            </p>
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={submitting || !selectedBooking || message.trim().length < 8}
              className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? "Invio in corso…" : "Invia messaggio"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function QuickFillButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full bg-white px-3 py-2 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-100 transition hover:bg-indigo-50"
    >
      {label}
    </button>
  );
}
