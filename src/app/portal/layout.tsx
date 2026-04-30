// Guest Self-Service Portal — Layout
// Mobile-first, no auth required, token-based access

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Portale Ospite | Ospite Facile",
  description: "Accedi alle informazioni del tuo soggiorno, istruzioni di check-in e guida locale.",
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-4">
          <div>
            <h1 className="text-lg font-bold text-indigo-950">Ospite Facile</h1>
            <p className="text-xs text-slate-500">Portale Ospite</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>🏠</span>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">{children}</main>
      <footer className="border-t border-slate-100 py-6 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Ospite Facile — Piattaforma gestione affitti brevi
      </footer>
    </div>
  );
}
