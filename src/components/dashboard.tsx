"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { useTranslation } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

interface SidebarItem {
  href: string;
  icon: ReactNode;
  label?: string;
  labelKey?: string;
}

interface DashboardLayoutProps {
  brand: string;
  items: SidebarItem[];
  children: ReactNode;
}

export function DashboardShell({ brand, items, children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 flex-shrink-0 border-r border-indigo-100 bg-white lg:block">
        <div className="flex h-full flex-col">
          <div className="border-b border-indigo-100 px-6 py-5">
            <Link href="/dashboard" className="text-lg font-bold text-indigo-950">
              {brand}
            </Link>
            <p className="mt-1 text-sm text-slate-500">{t("common.tagline")}</p>
            <LocaleSwitcher className="mt-4" />
          </div>
          <nav className="flex-1 space-y-1 px-3 py-4">
            {items.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(item.href + "/");
              const label = item.labelKey ? t(item.labelKey) : item.label ?? item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <span className="h-5 w-5">{item.icon}</span>
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <header className="border-b border-indigo-100 bg-white lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div>
              <Link href="/dashboard" className="text-lg font-bold text-indigo-950">
                {brand}
              </Link>
              <p className="mt-1 text-sm text-slate-500">{t("common.tagline")}</p>
            </div>
            <LocaleSwitcher className="shrink-0" />
          </div>
        </header>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  change?: string;
  trend?: "up" | "down" | "neutral";
}

export function StatCard({ label, value, change, trend }: StatCardProps) {
  return (
    <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-950">{value}</p>
      {change && (
        <p
          className={cn(
            "mt-2 text-sm font-medium",
            trend === "up" && "text-emerald-600",
            trend === "down" && "text-rose-600",
            trend === "neutral" && "text-slate-500"
          )}
        >
          {change}
        </p>
      )}
    </div>
  );
}
