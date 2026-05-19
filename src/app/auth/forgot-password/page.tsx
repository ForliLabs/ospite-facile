"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { FormField } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";

function formatExpiry(value: string | null) {
  if (!value) {
    return null;
  }

  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const { pushToast } = useToast();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();

      if (!response.ok) {
        const message = data.error || "Impossibile inviare il link di reset.";
        setError(message);
        pushToast({ title: "Invio non riuscito", description: message, variant: "error" });
        return;
      }

      setSent(true);
      setPreviewUrl(data.previewUrl ?? null);
      setExpiresAt(typeof data.expiresAt === "string" ? data.expiresAt : null);
      pushToast({
        title: "Richiesta inviata",
        description: "Se l'account esiste, troverai le istruzioni per il reset.",
        variant: "success",
      });
    } catch {
      const message = "Errore di connessione";
      setError(message);
      pushToast({ title: "Connessione non disponibile", description: message, variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  async function copyPreviewLink() {
    if (!previewUrl) {
      return;
    }

    await navigator.clipboard.writeText(previewUrl);
    pushToast({ title: "Link copiato", variant: "success" });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-indigo-100 bg-white p-8 shadow-lg">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">Reimposta la password</h1>
          <p className="mt-2 text-sm text-slate-500">
            Inserisci l&apos;email associata al tuo account e ti invieremo le istruzioni per reimpostare la password.
          </p>
        </div>

        {sent ? (
          <div className="mt-8 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-5 text-sm text-emerald-800">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-200 text-lg">
                  ✓
                </span>
                <div>
                  <p className="text-base font-semibold">Richiesta registrata</p>
                  <p className="mt-1 text-emerald-700">
                    Se l&apos;indirizzo <strong>{email}</strong> è associato a un account, riceverai un link per reimpostare la password.
                  </p>
                </div>
              </div>
            </div>

            {previewUrl ? (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-slate-700">
                <p className="font-medium text-slate-900">Ambiente demo: link disponibile subito</p>
                <p className="mt-1 text-slate-600">
                  La consegna email non è configurata in questo ambiente. Usa il link qui sotto per completare il reset{formatExpiry(expiresAt) ? ` entro il ${formatExpiry(expiresAt)}` : ""}.
                </p>
                <div className="mt-3 space-y-2">
                  <a
                    href={previewUrl}
                    className="block break-all rounded-2xl bg-white px-4 py-3 text-xs font-medium text-indigo-700 ring-1 ring-indigo-100 hover:bg-indigo-50"
                  >
                    {previewUrl}
                  </a>
                  <button
                    type="button"
                    onClick={copyPreviewLink}
                    className="inline-flex items-center justify-center rounded-2xl border border-indigo-100 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    Copia link di reset
                  </button>
                </div>
              </div>
            ) : null}

            <p className="text-center text-sm text-slate-500">
              Non hai ricevuto l&apos;email?{" "}
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setPreviewUrl(null);
                  setExpiresAt(null);
                }}
                className="font-medium text-indigo-600 hover:text-indigo-700"
              >
                Riprova
              </button>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            {error ? <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

            <FormField
              label="Email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nome@azienda.it"
              required
              autoComplete="email"
              hint="Inserisci l'email usata per la registrazione."
            />

            <SubmitButton loading={loading} loadingText="Invio in corso…">
              Invia link di reset
            </SubmitButton>
          </form>
        )}

        <div className="mt-6 text-center text-sm text-slate-500">
          <Link href="/auth/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            ← Torna al login
          </Link>
        </div>
      </div>
    </div>
  );
}
