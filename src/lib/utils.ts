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
