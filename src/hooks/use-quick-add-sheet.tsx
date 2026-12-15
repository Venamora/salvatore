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
  open: (tab?: QuickAddTab) => void;
  close: () => void;
  toggle: () => void;
  setActiveTab: (tab: QuickAddTab) => void;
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

  const open = useCallback((tab?: QuickAddTab) => {
    if (tab) {
      setActiveTab(tab);
    }
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggle = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const value = useMemo(
    () => ({
      isOpen,
      activeTab,
      open,
      close,
      toggle,
      setActiveTab,
    }),
    [isOpen, activeTab, open, close, toggle],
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
