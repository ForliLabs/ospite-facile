"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { FormField } from "@/components/ui";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { pushToast } = useToast();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);

    // Placeholder: simulate sending reset email
    await new Promise((resolve) => setTimeout(resolve, 1200));
    setSent(true);
    setLoading(false);
    pushToast({
      title: "Email inviata",
      description: "Controlla la tua casella di posta per reimpostare la password.",
      variant: "success",
    });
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
                  <p className="text-base font-semibold">Email inviata</p>
                  <p className="mt-1 text-emerald-700">
                    Se l&apos;indirizzo <strong>{email}</strong> è associato a un account, riceverai un link per reimpostare la password.
                  </p>
                </div>
              </div>
            </div>

            <p className="text-center text-sm text-slate-500">
              Non hai ricevuto l&apos;email?{" "}
              <button
                type="button"
                onClick={() => setSent(false)}
                className="font-medium text-indigo-600 hover:text-indigo-700"
              >
                Riprova
              </button>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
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
