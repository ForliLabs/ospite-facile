"use client";

import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "@/lib/i18n/client";

/**
 * Prominent banner warning users that the current page displays
 * sample/demo data from the deprecated lib/data module, not live
 * operational data from their actual properties and bookings.
 */
export function SampleDataBanner() {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 shadow-sm"
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-amber-900">
          {t("sampleData.bannerTitle")}
        </p>
        <p className="mt-1 text-sm text-amber-700">
          {t("sampleData.bannerDescription")}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="shrink-0 rounded-lg p-1.5 text-amber-500 transition hover:bg-amber-100 hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        aria-label={t("common.close")}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
