"use client";

import Link from "next/link";
import { useNavigationBlocker } from "@/contexts/navigation-blocker";
import type { ComponentProps } from "react";

/**
 * Drop-in replacement for next/link that respects the NavigationBlockerContext.
 * When navigation is blocked (e.g. unsaved form changes), shows a confirm dialog
 * before allowing the SPA transition.
 */
export function SafeLink({ children, ...props }: ComponentProps<typeof Link>) {
  const { confirmOrAllow } = useNavigationBlocker();

  return (
    <Link
      {...props}
      onNavigate={(e) => {
        if (!confirmOrAllow()) {
          e.preventDefault();
        }
      }}
    >
      {children}
    </Link>
  );
}
