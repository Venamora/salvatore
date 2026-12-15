"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

interface PrivacyModeContextValue {
  isBalanceHidden: boolean;
  toggleBalanceVisibility: () => void;
  setBalanceHidden: (hidden: boolean) => void;
}

const PrivacyModeContext = createContext<PrivacyModeContextValue | null>(null);

/**
 * Always initializes hidden (`true`) on every app launch / full reload
 * so monetary values never flash on screen in public.
 */
export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [isBalanceHidden, setIsBalanceHidden] = useState(true);

  const toggleBalanceVisibility = useCallback(() => {
    setIsBalanceHidden((prev) => !prev);
  }, []);

  const value = useMemo(
    () => ({
      isBalanceHidden,
      toggleBalanceVisibility,
      setBalanceHidden: setIsBalanceHidden,
    }),
    [isBalanceHidden, toggleBalanceVisibility],
  );

  return (
    <PrivacyModeContext.Provider value={value}>
      {children}
    </PrivacyModeContext.Provider>
  );
}

export function usePrivacyMode(): PrivacyModeContextValue {
  const context = useContext(PrivacyModeContext);
  if (!context) {
    throw new Error("usePrivacyMode must be used within PrivacyProvider.");
  }
  return context;
}
