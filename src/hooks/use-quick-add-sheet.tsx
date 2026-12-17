"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

export type QuickAddTab = "ai" | "scan" | "manual";

interface QuickAddSheetContextValue {
  isOpen: boolean;
  activeTab: QuickAddTab;
  manualPrefillText: string | null;
  open: (tab?: QuickAddTab) => void;
  close: () => void;
  toggle: () => void;
  setActiveTab: (tab: QuickAddTab) => void;
  switchToManualWithText: (text: string) => void;
  clearManualPrefill: () => void;
}

const QuickAddSheetContext = createContext<QuickAddSheetContextValue | null>(
  null,
);

export function QuickAddSheetProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<QuickAddTab>("ai");
  const [manualPrefillText, setManualPrefillText] = useState<string | null>(
    null,
  );

  const open = useCallback((tab?: QuickAddTab) => {
    if (tab) {
      setActiveTab(tab);
    }
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setManualPrefillText(null);
  }, []);

  const toggle = useCallback(() => {
    setIsOpen((prev) => {
      if (prev) {
        setManualPrefillText(null);
      }
      return !prev;
    });
  }, []);

  const switchToManualWithText = useCallback((text: string) => {
    setManualPrefillText(text.trim() || null);
    setActiveTab("manual");
  }, []);

  const clearManualPrefill = useCallback(() => {
    setManualPrefillText(null);
  }, []);

  const value = useMemo(
    () => ({
      isOpen,
      activeTab,
      manualPrefillText,
      open,
      close,
      toggle,
      setActiveTab,
      switchToManualWithText,
      clearManualPrefill,
    }),
    [
      isOpen,
      activeTab,
      manualPrefillText,
      open,
      close,
      toggle,
      switchToManualWithText,
      clearManualPrefill,
    ],
  );

  return (
    <QuickAddSheetContext.Provider value={value}>
      {children}
    </QuickAddSheetContext.Provider>
  );
}

export function useQuickAddSheet(): QuickAddSheetContextValue {
  const context = useContext(QuickAddSheetContext);
  if (!context) {
    throw new Error(
      "useQuickAddSheet must be used within QuickAddSheetProvider.",
    );
  }
  return context;
}
