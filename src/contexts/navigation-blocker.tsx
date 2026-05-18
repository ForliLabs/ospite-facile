"use client";

import { createContext, useState, useContext, useCallback, type ReactNode } from "react";

interface NavigationBlockerContextType {
  isBlocked: boolean;
  setIsBlocked: (blocked: boolean) => void;
  /** Convenience: returns true if navigation should proceed (not blocked, or user confirmed). */
  confirmOrAllow: () => boolean;
}

const NavigationBlockerContext = createContext<NavigationBlockerContextType>({
  isBlocked: false,
  setIsBlocked: () => {},
  confirmOrAllow: () => true,
});

export function NavigationBlockerProvider({ children }: { children: ReactNode }) {
  const [isBlocked, setIsBlocked] = useState(false);

  const confirmOrAllow = useCallback(() => {
    if (!isBlocked) return true;
    return window.confirm("Hai modifiche non salvate. Vuoi davvero uscire?");
  }, [isBlocked]);

  return (
    <NavigationBlockerContext.Provider value={{ isBlocked, setIsBlocked, confirmOrAllow }}>
      {children}
    </NavigationBlockerContext.Provider>
  );
}

export function useNavigationBlocker() {
  return useContext(NavigationBlockerContext);
}
