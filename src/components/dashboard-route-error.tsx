"use client";

import Link from "next/link";

export function DashboardRouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-3xl border border-rose-100 bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-500">Workspace momentaneamente non disponibile</p>
      <h1 className="mt-3 text-2xl font-bold text-slate-900">Non siamo riusciti a caricare questa sezione</h1>
      <p className="mt-3 text-sm text-slate-500">
        Riprova tra qualche secondo oppure torna alla panoramica per continuare a lavorare sul portfolio.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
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
          Torna alla dashboard
        </Link>
      </div>
    </div>
  );
}
