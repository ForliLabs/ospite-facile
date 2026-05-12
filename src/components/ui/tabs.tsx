"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Tab {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: string | number;
}

interface TabsProps {
  tabs: Tab[];
  defaultTab?: string;
  onChange?: (tabId: string) => void;
  children: (activeTab: string) => ReactNode;
  className?: string;
}

export function Tabs({ tabs, defaultTab, onChange, children, className }: TabsProps) {
  const initialTab = defaultTab ?? tabs[0]?.id ?? "";
  const [active, setActive] = useState(initialTab);
  const tabsId = useId();
  const activeIndex = useMemo(
    () => Math.max(
      tabs.findIndex((tab) => tab.id === active),
      0
    ),
    [active, tabs]
  );

  function handleChange(id: string) {
    setActive(id);
    onChange?.(id);
  }

  return (
    <div className={className}>
      <div className="flex gap-1 border-b border-slate-200" role="tablist" aria-label="Sezioni contenuto">
        {tabs.map((tab, index) => {
          const isActive = active === tab.id;
          const tabElementId = `${tabsId}-tab-${tab.id}`;
          const panelElementId = `${tabsId}-panel-${tab.id}`;

          return (
            <button
              key={tab.id}
              id={tabElementId}
              role="tab"
              type="button"
              aria-selected={isActive}
              aria-controls={panelElementId}
              tabIndex={isActive ? 0 : -1}
              onClick={() => handleChange(tab.id)}
              onKeyDown={(event) => {
                const nextIndex =
                  event.key === "ArrowRight"
                    ? (index + 1) % tabs.length
                    : event.key === "ArrowLeft"
                      ? (index - 1 + tabs.length) % tabs.length
                      : event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? tabs.length - 1
                          : null;

                if (nextIndex === null) {
                  return;
                }

                event.preventDefault();
                handleChange(tabs[nextIndex].id);
              }}
              className={cn(
                "inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                isActive
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
              )}
            >
              {tab.icon}
              {tab.label}
              {tab.badge != null && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div
        id={`${tabsId}-panel-${tabs[activeIndex]?.id ?? active}`}
        className="mt-4"
        role="tabpanel"
        aria-labelledby={`${tabsId}-tab-${tabs[activeIndex]?.id ?? active}`}
      >
        {children(active)}
      </div>
    </div>
  );
}
