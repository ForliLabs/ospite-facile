"use client";

import Link from "next/link";
import { SafeLink } from "@/components/safe-link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronUp, Menu, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { useTranslation } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

interface SidebarItem {
  href: string;
  icon: ReactNode;
  label?: string;
  labelKey?: string;
}

export interface NavigationSection {
  titleKey: string;
  items: SidebarItem[];
}

interface DashboardLayoutProps {
  brand: string;
  sections: NavigationSection[];
  children: ReactNode;
}

export function DashboardShell({ brand, sections, children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [selectedCommandIndex, setSelectedCommandIndex] = useState(0);
  const commandInputRef = useRef<HTMLInputElement>(null);

  const items = useMemo(() => sections.flatMap((s) => s.items), [sections]);

  // First section items for primary bottom nav; remaining sections for "More" sheet
  const primaryMobileItems = useMemo(() => sections[0]?.items.slice(0, 4) ?? [], [sections]);
  const secondarySections = useMemo(() => sections.slice(1), [sections]);

  const commandItems = useMemo(
    () =>
      items.map((item) => {
        const label = item.labelKey ? t(item.labelKey) : item.label ?? item.href;
        return {
          href: item.href,
          label,
          searchText: `${label} ${item.href.replaceAll("/", " ")}`.toLowerCase(),
          icon: item.icon,
        };
      }),
    [items, t]
  );
  const filteredCommandItems = useMemo(() => {
    if (!commandQuery.trim()) {
      return commandItems;
    }

    const normalizedQuery = commandQuery.trim().toLowerCase();
    return commandItems.filter((item) => item.searchText.includes(normalizedQuery));
  }, [commandItems, commandQuery]);

  const closeCommandPalette = useCallback(() => {
    setPaletteOpen(false);
    setCommandQuery("");
    setSelectedCommandIndex(0);
  }, []);

  const openCommandPalette = useCallback(() => {
    setPaletteOpen(true);
    setCommandQuery("");
    setSelectedCommandIndex(0);
  }, []);

  const activateCommand = useCallback((href: string) => {
    closeCommandPalette();
    setMobileMenuOpen(false);
    router.push(href);
  }, [closeCommandPalette, router]);

  useEffect(() => {
    if (!mobileMenuOpen && !mobileMoreOpen) return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        setMobileMoreOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen, mobileMoreOpen]);

  useEffect(() => {
    if (!paletteOpen) {
      return;
    }

    const frame = requestAnimationFrame(() => commandInputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [paletteOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        if (isTextInputElement(event.target)) {
          return;
        }

        event.preventDefault();
        setPaletteOpen((currentOpen) => !currentOpen);
        setCommandQuery("");
        setSelectedCommandIndex(0);
        return;
      }

      if (!paletteOpen) {
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        closeCommandPalette();
        return;
      }

      if (!filteredCommandItems.length) {
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedCommandIndex((currentIndex) => (currentIndex + 1) % filteredCommandItems.length);
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedCommandIndex((currentIndex) =>
          (currentIndex - 1 + filteredCommandItems.length) % filteredCommandItems.length
        );
      }

      if (event.key === "Enter") {
        event.preventDefault();
        activateCommand(filteredCommandItems[selectedCommandIndex]?.href ?? filteredCommandItems[0].href);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activateCommand, closeCommandPalette, filteredCommandItems, paletteOpen, selectedCommandIndex]);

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
            <button
              type="button"
              onClick={openCommandPalette}
              className="mt-4 inline-flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              aria-haspopup="dialog"
              aria-expanded={paletteOpen}
            >
              <span className="inline-flex items-center gap-2">
                <Search className="h-4 w-4" />
                Vai a una sezione
              </span>
              <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-400">⌘K</span>
            </button>
          </div>
          <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Navigazione dashboard">
            {sections.map((section) => (
              <div key={section.titleKey}>
                <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                  {t(section.titleKey)}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => renderNavItem(item, pathname, t, true))}
                </div>
              </div>
            ))}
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
            <div className="space-y-3 border-b border-indigo-100 px-5 py-4">
              <LocaleSwitcher />
              <button
                type="button"
                onClick={openCommandPalette}
                className="inline-flex w-full items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                aria-haspopup="dialog"
                aria-expanded={paletteOpen}
              >
                <Search className="h-4 w-4" />
                {t("dashboardShell.openCommandPalette")}
              </button>
            </div>
            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Menu mobile dashboard">
              {sections.map((section) => (
                <div key={section.titleKey}>
                  <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                    {t(section.titleKey)}
                  </p>
                  <div className="space-y-1">
                    {section.items.map((item) => renderNavItem(item, pathname, t, false, () => setMobileMenuOpen(false)))}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        </>
      ) : null}

      {paletteOpen ? (
        <div className="fixed inset-0 z-[60] flex items-start justify-center bg-slate-950/40 p-4 pt-20 backdrop-blur-sm" onClick={closeCommandPalette}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashboard-command-palette-title"
            className="w-full max-w-2xl overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p id="dashboard-command-palette-title" className="sr-only">Command palette dashboard</p>
            <div className="border-b border-slate-100 px-4 py-4">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  ref={commandInputRef}
                  type="text"
                  value={commandQuery}
                  onChange={(event) => {
                    setCommandQuery(event.target.value);
                    setSelectedCommandIndex(0);
                  }}
                  placeholder="Vai a proprietà, compliance, pricing…"
                  aria-label={t("dashboardShell.searchDashboard")}
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
                <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-400">Esc</span>
              </div>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-3">
              {filteredCommandItems.length ? (
                <div role="listbox" aria-label="Risultati command palette" className="space-y-2">
                  {filteredCommandItems.map((item, index) => {
                    const isActive = index === selectedCommandIndex;
                    const isCurrent = item.href === "/dashboard"
                      ? pathname === item.href
                      : pathname === item.href || pathname.startsWith(item.href + "/");

                    return (
                      <button
                        key={item.href}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onMouseEnter={() => setSelectedCommandIndex(index)}
                        onClick={() => activateCommand(item.href)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                          isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-700 hover:bg-slate-50"
                        )}
                      >
                        <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-slate-500 ring-1 ring-slate-200">
                          {item.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-900">{item.label}</span>
                          <span className="block text-xs text-slate-500">{item.href}</span>
                        </span>
                        {isCurrent ? <span className="text-xs font-semibold text-indigo-500">{t("dashboardShell.active")}</span> : null}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
                  {t("dashboardShell.noCommandResults")}
                </div>
              )}
            </div>
          </div>
        </div>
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openCommandPalette}
                className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                aria-haspopup="dialog"
                aria-expanded={paletteOpen}
                aria-label={t("dashboardShell.openCommandPalette")}
              >
                <Search className="h-5 w-5" />
              </button>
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
          </div>
        </header>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
      </main>

      {mobileMoreOpen ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden"
            aria-label={t("common.close")}
            onClick={() => setMobileMoreOpen(false)}
          />
          <aside
            className="fixed inset-x-0 bottom-0 z-50 max-h-[70vh] overflow-y-auto rounded-t-3xl border-t border-indigo-100 bg-white pb-6 shadow-2xl lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={t("dashboardShell.moreSections")}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
              <p className="text-sm font-semibold text-slate-900">{t("dashboardShell.moreSections")}</p>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                aria-label={t("common.close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-5 px-4 pt-3" aria-label="Sezioni aggiuntive">
              {secondarySections.map((section) => (
                <div key={section.titleKey}>
                  <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                    {t(section.titleKey)}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {section.items.map((item) => {
                      const isActive = item.href === "/dashboard"
                        ? pathname === item.href
                        : pathname === item.href || pathname.startsWith(item.href + "/");
                      const label = item.labelKey ? t(item.labelKey) : item.label ?? item.href;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMoreOpen(false)}
                          className={cn(
                            "flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-center text-[11px] font-medium transition",
                            isActive
                              ? "bg-indigo-50 text-indigo-700"
                              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          )}
                        >
                          <span className="h-5 w-5">{item.icon}</span>
                          <span className="line-clamp-2 leading-tight">{label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        </>
      ) : null}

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
          <button
            type="button"
            onClick={() => setMobileMoreOpen(true)}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-center text-[11px] font-medium transition",
              mobileMoreOpen
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            )}
            aria-label={t("dashboardShell.moreSections")}
            aria-expanded={mobileMoreOpen}
          >
            <ChevronUp className="h-5 w-5" />
            <span className="line-clamp-1">{t("dashboardShell.moreButton")}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

function isTextInputElement(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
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
    <SafeLink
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
      {includeShortcutHint && isActive ? <span className="text-xs text-indigo-500">{t("dashboardShell.active")}</span> : null}
    </SafeLink>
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
