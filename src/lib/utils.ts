/**
 * @module utils
 * @description Shared utility functions used across the application.
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind CSS class names with conflict resolution.
 * Combines `clsx` (conditional classes) with `tailwind-merge` (deduplication).
 *
 * @param inputs - Class values to merge (strings, arrays, objects, conditionals).
 * @returns A single merged class string with Tailwind conflicts resolved.
 *
 * @example
 * ```tsx
 * <div className={cn("px-4 py-2", isActive && "bg-indigo-500", className)} />
 * ```
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Booking Date Helpers ───

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validate that a string is a well-formed ISO date (YYYY-MM-DD) representing
 * a real calendar day. Returns false for "2026-02-30" or "not-a-date".
 */
export function isValidISODate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}

/**
 * Timezone-safe night count between two ISO date strings.
 * Uses date-component arithmetic instead of millisecond subtraction to avoid
 * DST and timezone drift issues. Returns 0 if inputs are invalid or endDate <= startDate.
 */
export function calculateNightCount(startDate: string, endDate: string): number {
  if (!isValidISODate(startDate) || !isValidISODate(endDate)) return 0;
  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);
  // Use UTC to avoid any local timezone DST shifts
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  const diff = endMs - startMs;
  if (diff <= 0) return 0;
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

/**
 * Validate a booking date range: both dates must be valid ISO dates,
 * and endDate must be strictly after startDate.
 * Returns null on success, or an error message string.
 */
export function validateBookingDates(
  startDate: string,
  endDate: string,
): string | null {
  if (!isValidISODate(startDate)) {
    return "La data di inizio non è una data valida (formato: YYYY-MM-DD)";
  }
  if (!isValidISODate(endDate)) {
    return "La data di fine non è una data valida (formato: YYYY-MM-DD)";
  }
  if (startDate >= endDate) {
    return "La data di fine deve essere successiva alla data di inizio";
  }
  return null;
}
