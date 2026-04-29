import { cn } from "@/lib/utils";
import { type ReactNode } from "react";

interface TimelineItem {
  id: string;
  title: string;
  description?: string;
  timestamp?: string;
  icon?: ReactNode;
  status?: "completed" | "active" | "pending" | "error";
}

interface TimelineProps {
  items: TimelineItem[];
  className?: string;
}

const statusDot: Record<string, string> = {
  completed: "bg-emerald-500 ring-emerald-100",
  active: "bg-indigo-500 ring-indigo-100 animate-pulse",
  pending: "bg-slate-300 ring-slate-100",
  error: "bg-rose-500 ring-rose-100",
};

export function Timeline({ items, className }: TimelineProps) {
  return (
    <div className={cn("relative space-y-0", className)}>
      {items.map((item, i) => (
        <div key={item.id} className="relative flex gap-4 pb-6 last:pb-0">
          {i < items.length - 1 && (
            <div className="absolute left-[11px] top-6 h-full w-0.5 bg-slate-200" />
          )}
          <div className="relative flex-shrink-0 pt-0.5">
            {item.icon ?? (
              <div
                className={cn(
                  "h-6 w-6 rounded-full ring-4",
                  statusDot[item.status ?? "pending"]
                )}
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900">{item.title}</p>
            {item.description && <p className="mt-0.5 text-sm text-slate-500">{item.description}</p>}
            {item.timestamp && <p className="mt-1 text-xs text-slate-400">{item.timestamp}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
