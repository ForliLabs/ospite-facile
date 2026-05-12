"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DropdownItem {
  id: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
}

interface DropdownProps {
  trigger: ReactNode;
  items: DropdownItem[];
  onSelect: (id: string) => void;
  align?: "left" | "right";
  className?: string;
}

export function Dropdown({ trigger, items, onSelect, align = "left", className }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const id = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const enabledItems = useMemo(() => items.filter((item) => !item.disabled), [items]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const nextItem = items[activeIndex];
    const focusIndex = !nextItem || nextItem.disabled
      ? items.findIndex((item) => !item.disabled)
      : activeIndex;

    if (focusIndex >= 0) {
      itemRefs.current[focusIndex]?.focus();
    }
  }, [activeIndex, items, open]);

  function closeMenu() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function openMenu(startIndex = 0) {
    const firstEnabledIndex = items.findIndex((item) => !item.disabled);
    setActiveIndex(startIndex >= 0 ? startIndex : Math.max(firstEnabledIndex, 0));
    setOpen(true);
  }

  function moveActive(direction: 1 | -1) {
    if (!enabledItems.length) {
      return;
    }

    const enabledIndexes = items
      .map((item, index) => ({ index, disabled: item.disabled }))
      .filter((item) => !item.disabled)
      .map((item) => item.index);
    const currentEnabledIndex = Math.max(enabledIndexes.indexOf(activeIndex), 0);
    const nextEnabledIndex = (currentEnabledIndex + direction + enabledIndexes.length) % enabledIndexes.length;
    setActiveIndex(enabledIndexes[nextEnabledIndex]);
  }

  return (
    <div ref={containerRef} className={cn("relative inline-block", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={`${id}-menu`}
        onClick={() => (open ? closeMenu() : openMenu(activeIndex))}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            if (!open) {
              openMenu();
              return;
            }
            moveActive(1);
          }

          if (event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) {
              openMenu(items.length - 1);
              return;
            }
            moveActive(-1);
          }

          if (event.key === "Escape" && open) {
            event.preventDefault();
            closeMenu();
          }
        }}
        className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        {trigger}
      </button>
      {open && (
        <div
          id={`${id}-menu`}
          role="menu"
          aria-orientation="vertical"
          className={cn(
            "absolute z-20 mt-1 min-w-[180px] rounded-xl border border-slate-200 bg-white py-1 shadow-lg",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {items.map((item, index) => (
            <button
              key={item.id}
              ref={(element) => {
                itemRefs.current[index] = element;
              }}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              tabIndex={index === activeIndex ? 0 : -1}
              onMouseEnter={() => {
                if (!item.disabled) {
                  setActiveIndex(index);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  moveActive(1);
                }

                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  moveActive(-1);
                }

                if (event.key === "Escape") {
                  event.preventDefault();
                  closeMenu();
                }
              }}
              onClick={() => {
                onSelect(item.id);
                closeMenu();
              }}
              className={cn(
                "flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                item.danger ? "text-rose-600 hover:bg-rose-50" : "text-slate-700 hover:bg-slate-50",
                index === activeIndex && !item.disabled && (item.danger ? "bg-rose-50" : "bg-slate-50"),
                item.disabled && "cursor-not-allowed opacity-40"
              )}
            >
              {item.icon && <span className="h-4 w-4">{item.icon}</span>}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
