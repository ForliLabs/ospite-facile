"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { PasswordInput } from "@/components/ui/password-input";
import { PasswordStrengthMeter } from "@/components/ui/password-strength-meter";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";

interface ResetPasswordFormProps {
  token: string;
  email: string;
}

export function ResetPasswordForm({ token, email }: ResetPasswordFormProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);
  const { pushToast } = useToast();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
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
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        const message = data.error || "Impossibile aggiornare la password.";
        setError(message);
        pushToast({ title: "Reset non riuscito", description: message, variant: "error" });
        return;
      }

      setCompleted(true);
      pushToast({ title: "Password aggiornata", variant: "success" });
    } catch {
      const message = "Errore di connessione";
      setError(message);
      pushToast({ title: "Connessione non disponibile", description: message, variant: "error" });
    } finally {
      setLoading(false);
    }
  }

  if (completed) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-5 text-sm text-emerald-800">
          <p className="text-base font-semibold">Password aggiornata</p>
          <p className="mt-2">
            L&apos;account <strong>{email}</strong> ora usa la nuova password. Per sicurezza ti chiediamo di accedere di nuovo.
          </p>
        </div>
        <Link
          href="/auth/login"
          className="inline-flex w-full items-center justify-center rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Vai al login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="space-y-1.5">
        <PasswordInput
          label="Nuova password"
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
        placeholder="Ripeti la nuova password"
        required
        minLength={8}
        autoComplete="new-password"
        error={confirmPassword && confirmPassword !== password ? "Le password non coincidono." : undefined}
      />

      <SubmitButton loading={loading} loadingText="Aggiornamento in corso…">
        Salva nuova password
      </SubmitButton>
    </form>
  );
}
