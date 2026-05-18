"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { FormField } from "@/components/ui";
import { PasswordInput } from "@/components/ui/password-input";
import { PasswordStrengthMeter } from "@/components/ui/password-strength-meter";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { pushToast } = useToast();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Usa una password di almeno 8 caratteri.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Le password non coincidono.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });

      const data = await res.json();
      if (!res.ok) {
        const message = data.error || "Errore di registrazione";
        setError(message);
        pushToast({ title: "Registrazione non riuscita", description: message, variant: "error" });
        return;
      }

      pushToast({ title: "Account creato", description: "Benvenuto in Ospite Facile.", variant: "success" });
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
          <h1 className="text-2xl font-bold text-slate-900">Crea il tuo account</h1>
          <p className="mt-2 text-sm text-slate-500">Attiva il setup iniziale e configura la prima proprietà in pochi minuti.</p>
        </div>

        <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-sm text-slate-600">
          <p className="font-medium text-slate-900">Cosa succede dopo?</p>
          <p className="mt-1">Entrerai direttamente nell&apos;onboarding guidato per impostare proprietà, compliance e calendario.</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {error ? <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

          <FormField
            label="Nome completo"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Mario Rossi"
            autoComplete="name"
            hint="Comparirà nei riepiloghi operativi e nelle comunicazioni interne."
          />

          <FormField
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nome@azienda.it"
            required
            autoComplete="email"
          />

          <div className="space-y-1.5">
            <PasswordInput
              label="Password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Almeno 8 caratteri"
              required
              minLength={8}
              autoComplete="new-password"
              hint={password ? undefined : "Usa una password lunga almeno 8 caratteri."}
            />
            <PasswordStrengthMeter password={password} />
          </div>

          <PasswordInput
            label="Conferma password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Ripeti la password"
            required
            minLength={8}
            autoComplete="new-password"
            error={confirmPassword && confirmPassword !== password ? "Le password non coincidono." : undefined}
          />

          <SubmitButton loading={loading} loadingText="Registrazione in corso…">
            Crea account
          </SubmitButton>
        </form>

        <div className="mt-6 text-center text-sm text-slate-500">
          Hai già un account?{" "}
          <Link href="/auth/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Accedi
          </Link>
        </div>
      </div>
    </div>
  );
}
