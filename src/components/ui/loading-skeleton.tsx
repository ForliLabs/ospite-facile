import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
  variant?: "text" | "circular" | "rectangular";
  width?: string | number;
  height?: string | number;
}

export function Skeleton({ className, variant = "text", width, height }: SkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Caricamento…"
      className={cn(
        "animate-pulse bg-slate-200",
        variant === "circular" && "rounded-full",
        variant === "rectangular" && "rounded-xl",
        variant === "text" && "rounded-md",
        className
      )}
      style={{ width, height: height ?? (variant === "text" ? "1em" : undefined) }}
    />
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div role="status" aria-label="Caricamento scheda…" className={cn("rounded-3xl border border-slate-100 bg-white p-6 shadow-sm", className)}>
      <Skeleton className="mb-2 h-4 w-24" />
      <Skeleton className="mb-3 h-8 w-32" />
      <Skeleton className="h-3 w-40" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div role="status" aria-label="Caricamento tabella…" className="overflow-hidden rounded-xl border border-slate-200">
      <div className="border-b bg-slate-50 px-4 py-3">
        <div className="flex gap-8">
          {Array.from({ length: cols }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-8 border-b border-slate-50 px-4 py-3">
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} className="h-4 w-16" />
          ))}
        </div>
      ))}
    </div>
  );
}
