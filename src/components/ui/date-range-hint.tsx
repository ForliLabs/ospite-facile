"use client";

import { useMemo } from "react";
import { calculateNightCount } from "@/lib/utils";

interface DateRangeHintProps {
  startDate: string;
  endDate: string;
  minNights?: number;
}

/**
 * Live hint shown between check-in/check-out date fields.
 * Shows night count, minimum-stay guidance, and inline too-short-stay warning.
 */
export function DateRangeHint({ startDate, endDate, minNights }: DateRangeHintProps) {
  const info = useMemo(() => {
    const nights = startDate && endDate ? calculateNightCount(startDate, endDate) : 0;
    const tooShort = minNights != null && minNights > 1 && nights > 0 && nights < minNights;
    return { nights, tooShort };
  }, [startDate, endDate, minNights]);

  // Always show minimum-stay guidance when minNights > 1 and no dates selected yet
  const showGuidance = minNights != null && minNights > 1;
  const hasNights = info.nights > 0;

  if (!showGuidance && !hasNights) return null;

  return (
    <div className="col-span-full" aria-live="polite" aria-atomic="true">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        {hasNights && (
          <span className={`font-medium ${info.tooShort ? "text-amber-600" : "text-indigo-600"}`}>
            {info.nights} {info.nights === 1 ? "notte" : "notti"} selezionate
          </span>
        )}
        {info.tooShort && (
          <span className="text-amber-600">
            ⚠ Soggiorno minimo: {minNights} notti
          </span>
        )}
        {showGuidance && !hasNights && (
          <span className="text-slate-400">
            Soggiorno minimo: {minNights} notti
          </span>
        )}
      </div>
    </div>
  );
}
