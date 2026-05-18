"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { ToastProvider } from "@/components/ui/toast";
import { NavigationBlockerProvider } from "@/contexts/navigation-blocker";
import { I18nProvider } from "@/lib/i18n/client";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n";

function readStoredLocale(): Locale {
  if (typeof window === "undefined") {
    return DEFAULT_LOCALE;
  }

  const storedLocale = window.localStorage.getItem("ospite_locale");
  return storedLocale && SUPPORTED_LOCALES.includes(storedLocale as Locale)
    ? (storedLocale as Locale)
    : DEFAULT_LOCALE;
}

function ProviderErrorFallback() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="text-5xl">⚠️</span>
      <h1 className="text-3xl font-bold text-slate-900">Impossibile caricare l&apos;interfaccia</h1>
      <p className="text-sm text-slate-500">
        Ricarica la pagina per ripristinare la sessione oppure torna alla home per ricominciare il flusso.
      </p>
      <Link
        href="/"
        className="rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        Torna alla home
      </Link>
    </main>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const initialLocale = useSyncExternalStore(
    () => () => {},
    readStoredLocale,
    () => DEFAULT_LOCALE
  );

  return (
    <ErrorBoundary fallback={<ProviderErrorFallback />}>
      <NavigationBlockerProvider>
        <ToastProvider>
          <I18nProvider key={initialLocale} initialLocale={initialLocale}>
            {children}
          </I18nProvider>
        </ToastProvider>
      </NavigationBlockerProvider>
    </ErrorBoundary>
  );
}
