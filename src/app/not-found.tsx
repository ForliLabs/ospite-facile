import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="text-5xl">🔎</span>
      <h1 className="text-3xl font-bold text-slate-900">Pagina non trovata</h1>
      <p className="max-w-xl text-sm text-slate-500">
        Il contenuto richiesto non è disponibile o è stato spostato. Usa la navigazione principale per tornare in un flusso valido.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Home</Link>
        <Link href="/dashboard" className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">Dashboard</Link>
      </div>
    </main>
  );
}
