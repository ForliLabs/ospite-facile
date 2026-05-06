"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/toast";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { pushToast } = useToast();

  useEffect(() => {
    pushToast({
      title: "Si è verificato un errore imprevisto",
      description: error.message,
      variant: "error",
    });
  }, [error.message, pushToast]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="text-5xl">⚠️</span>
      <h1 className="text-3xl font-bold text-slate-900">Qualcosa è andato storto</h1>
      <p className="max-w-xl text-sm text-slate-500">
        L&apos;app ha intercettato un errore imprevisto. Puoi riprovare subito oppure tornare alla dashboard.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Riprova
        </button>
        <Link
          href="/dashboard"
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Vai alla dashboard
        </Link>
      </div>
    </main>
  );
}
