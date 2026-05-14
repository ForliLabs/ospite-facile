"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { FormField } from "@/components/ui";
import { PasswordInput } from "@/components/ui/password-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { pushToast } = useToast();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        const message = data.error || "Errore di login";
        setError(message);
        pushToast({ title: "Accesso non riuscito", description: message, variant: "error" });
        return;
      }

      pushToast({ title: "Accesso effettuato", variant: "success" });
      router.push("/dashboard");
      router.refresh();
    } catch {
      const message = "Errore di connessione";
      setError(message);
      pushToast({ title: "Connessione non disponibile", description: message, variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-indigo-100 bg-white p-8 shadow-lg">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">Accedi a Ospite Facile</h1>
          <p className="mt-2 text-sm text-slate-500">Gestisci prenotazioni, compliance e operatività da un unico posto.</p>
        </div>

        <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-slate-600">
          <p className="font-medium text-slate-900">Accesso sicuro</p>
          <p className="mt-1">Usa il tuo account personale. Le credenziali demo non vengono più mostrate nell&apos;interfaccia.</p>
        </div>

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
            hint="Usa l'indirizzo email associato al tuo account host o property manager."
          />

          <PasswordInput
            label="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Inserisci la tua password"
            required
            autoComplete="current-password"
          />

          <div className="flex justify-end">
            <Link
              href="/auth/forgot-password"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              Password dimenticata?
            </Link>
          </div>

          <SubmitButton loading={loading} loadingText="Accesso in corso…">
            Accedi
          </SubmitButton>
        </form>

        <div className="mt-6 text-center text-sm text-slate-500">
          Non hai un account?{" "}
          <Link href="/auth/register" className="font-medium text-indigo-600 hover:text-indigo-700">
            Registrati
          </Link>
        </div>
      </div>
    </div>
  );
}
