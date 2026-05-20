"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/toast";

interface BookingPortalCardProps {
  bookingId: string;
  guestName: string;
  propertyName: string;
}

interface PortalLinkState {
  url: string;
  expiresAt: string;
}

function formatExpiry(value: string) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function BookingPortalCard({ bookingId, guestName, propertyName }: BookingPortalCardProps) {
  const [portalLink, setPortalLink] = useState<PortalLinkState | null>(null);
  const [loading, setLoading] = useState(false);
  const { pushToast } = useToast();

  async function generatePortalLink() {
    setLoading(true);

    try {
      const response = await fetch("/api/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId }),
      });
      const data = await response.json();

      if (!response.ok) {
        pushToast({
          title: "Link non disponibile",
          description: data.error || "Riprova tra qualche istante.",
          variant: "error",
        });
        return;
      }

      setPortalLink({
        url: String(data.portalUrl),
        expiresAt: String(data.expiresAt),
      });
      pushToast({ title: "Link portale creato", variant: "success" });
    } catch {
      pushToast({ title: "Errore di connessione", variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function copyLink() {
    if (!portalLink?.url) {
      return;
    }

    await navigator.clipboard.writeText(portalLink.url);
    pushToast({ title: "Link copiato", description: portalLink.url, variant: "success" });
  }

  return (
    <section className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-500">Guest portal</p>
          <h2 className="mt-2 text-xl font-semibold text-slate-900">Link self-service per {guestName}</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Invia un link sicuro per condividere check-in, contatti, documenti richiesti e gli eventuali codici smart-lock attivi per {propertyName}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void generatePortalLink()}
          disabled={loading}
          className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? "Creazione link…" : portalLink ? "Rigenera link" : "Genera link ospite"}
        </button>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
          {portalLink ? (
            <>
              <p className="font-medium text-slate-900">Link pronto da condividere</p>
              <a
                href={portalLink.url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 block break-all rounded-2xl bg-white px-4 py-3 text-xs font-medium text-indigo-700 ring-1 ring-indigo-100 hover:bg-indigo-50"
              >
                {portalLink.url}
              </a>
              <p className="mt-2 text-xs text-slate-500">Scade il {formatExpiry(portalLink.expiresAt)}.</p>
            </>
          ) : (
            <>
              <p className="font-medium text-slate-900">Quando usarlo</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>• conferma pre-arrivo con istruzioni e recapiti</li>
                <li>• promemoria documenti e regole della casa</li>
                <li>• accesso rapido ai codici smart-lock già attivati</li>
              </ul>
            </>
          )}
        </div>

        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-slate-700">
          <p className="font-medium text-slate-900">Azioni consigliate</p>
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={() => void copyLink()}
              disabled={!portalLink}
              className="inline-flex w-full items-center justify-center rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Copia link
            </button>
            {portalLink ? (
              <a
                href={portalLink.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-indigo-700 ring-1 ring-indigo-100 transition hover:bg-indigo-50"
              >
                Apri portale ospite
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
