"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const primaryMobileItems = useMemo(() => items.slice(0, 5), [items]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-72 flex-shrink-0 border-r border-indigo-100 bg-white lg:block">
        <div className="flex h-full flex-col">
          <div className="border-b border-indigo-100 px-6 py-5">
            <Link href="/dashboard" className="text-lg font-bold text-indigo-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
              {brand}
            </Link>
            <p className="mt-1 text-sm text-slate-500">{t("common.tagline")}</p>
            <LocaleSwitcher className="mt-4" />
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigazione dashboard">
            {items.map((item) => renderNavItem(item, pathname, t, true))}
          </nav>
        </div>
      </aside>

      {mobileMenuOpen ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden"
            aria-label="Chiudi menu"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            id="mobile-dashboard-menu"
            className="fixed inset-y-0 left-0 z-50 flex w-[88vw] max-w-xs flex-col border-r border-indigo-100 bg-white shadow-2xl lg:hidden"
          >
            <div className="flex items-start justify-between border-b border-indigo-100 px-5 py-5">
              <div>
                <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="text-lg font-bold text-indigo-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
                  {brand}
                </Link>
                <p className="mt-1 text-sm text-slate-500">{t("common.tagline")}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                aria-label="Chiudi menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-indigo-100 px-5 py-4">
              <LocaleSwitcher />
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Menu mobile dashboard">
              {items.map((item) => renderNavItem(item, pathname, t, false, () => setMobileMenuOpen(false)))}
            </nav>
          </aside>
        </>
      ) : null}

      <main className="flex-1 overflow-y-auto pb-24 lg:pb-0">
        <header className="sticky top-0 z-30 border-b border-indigo-100 bg-white/95 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <Link href="/dashboard" className="text-lg font-bold text-indigo-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
                {brand}
              </Link>
              <p className="mt-1 line-clamp-1 text-sm text-slate-500">{t("common.tagline")}</p>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-dashboard-menu"
              aria-label="Apri menu di navigazione"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </header>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-indigo-100 bg-white/95 px-2 py-2 backdrop-blur lg:hidden" aria-label="Azioni rapide dashboard">
        <div className="mx-auto grid max-w-7xl grid-cols-5 gap-2">
          {primaryMobileItems.map((item) => {
            const isActive = item.href === "/dashboard"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(item.href + "/");
            const label = item.labelKey ? t(item.labelKey) : item.label ?? item.href;

            return (
              <Link
                key={`mobile-${item.href}`}
                href={item.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-center text-[11px] font-medium transition",
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <span className="h-5 w-5">{item.icon}</span>
                <span className="line-clamp-1">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function renderNavItem(
  item: SidebarItem,
  pathname: string,
  t: ReturnType<typeof useTranslation>["t"],
  includeShortcutHint: boolean,
  onClick?: () => void
) {
  const isActive =
    item.href === "/dashboard"
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(item.href + "/");
  const label = item.labelKey ? t(item.labelKey) : item.label ?? item.href;

  return (
    <Link
      key={item.href}
      href={item.href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
        isActive
          ? "bg-indigo-50 text-indigo-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      )}
    >
      <span className="h-5 w-5">{item.icon}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {includeShortcutHint && isActive ? <span className="text-xs text-indigo-500">Attivo</span> : null}
    </Link>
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
