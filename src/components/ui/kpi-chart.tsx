"use client";

import { cn } from "@/lib/utils";

interface DataPoint {
  label: string;
  value: number;
}

interface KPIChartProps {
  title: string;
  data: DataPoint[];
  type?: "bar" | "horizontal-bar";
  formatValue?: (v: number) => string;
  color?: string;
  className?: string;
}

export function KPIChart({
  title,
  data,
  type = "bar",
  formatValue = (v) => String(v),
  color = "bg-indigo-500",
  className,
}: KPIChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1);

  if (type === "horizontal-bar") {
    return (
      <div className={cn("space-y-3", className)}>
        <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
        {data.map((d) => (
          <div key={d.label} className="space-y-1">
            <div className="flex justify-between text-xs text-slate-500">
              <span>{d.label}</span>
              <span className="font-medium text-slate-700">{formatValue(d.value)}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100">
              <div
                className={cn("h-2 rounded-full transition-all", color)}
                style={{ width: `${(d.value / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
      <div className="flex items-end gap-2" style={{ height: 120 }}>
        {data.map((d) => (
          <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs font-medium text-slate-600">{formatValue(d.value)}</span>
            <div
              className={cn("w-full min-w-[20px] rounded-t-md transition-all", color)}
              style={{ height: `${Math.max(4, (d.value / max) * 100)}%` }}
            />
            <span className="text-xs text-slate-400 truncate max-w-full">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
