"use client";

import { useSyncExternalStore, type ReactNode } from "react";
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

export function Providers({ children }: { children: ReactNode }) {
  const initialLocale = useSyncExternalStore(
    () => () => {},
    readStoredLocale,
    () => DEFAULT_LOCALE
  );

  return (
    <I18nProvider key={initialLocale} initialLocale={initialLocale}>
      {children}
    </I18nProvider>
  );
}
