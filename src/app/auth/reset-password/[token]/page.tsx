import Link from "next/link";
import { getPasswordResetTokenState } from "@/lib/password-reset";
import { ResetPasswordForm } from "./reset-password-form";

interface ResetPasswordPageProps {
  params: Promise<{ token: string }>;
}

function formatExpiry(expiresAt: Date) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(expiresAt);
}

export default async function ResetPasswordPage({ params }: ResetPasswordPageProps) {
  const { token } = await params;
  const resetState = await getPasswordResetTokenState(token);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-indigo-100 bg-white p-8 shadow-lg">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">Scegli una nuova password</h1>
          <p className="mt-2 text-sm text-slate-500">
            {resetState
              ? "Aggiorna le credenziali e rientra nel dashboard con la nuova password."
              : "Questo link di reset non è più valido oppure è già stato usato."}
          </p>
        </div>

        {resetState ? (
          <div className="mt-8 space-y-5">
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4 text-sm text-slate-600">
              <p className="font-medium text-slate-900">Link attivo per {resetState.user.email}</p>
              <p className="mt-1">Scade il {formatExpiry(resetState.expiresAt)}.</p>
            </div>
            <ResetPasswordForm token={token} email={resetState.user.email} />
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-5 text-sm text-amber-900">
              <p className="font-semibold">Richiedi un nuovo link</p>
              <p className="mt-1">
                Per motivi di sicurezza i link di reset scadono automaticamente dopo poche ore oppure quando la password viene aggiornata.
              </p>
            </div>
            <Link
              href="/auth/forgot-password"
              className="inline-flex w-full items-center justify-center rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Richiedi un nuovo link
            </Link>
          </div>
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
