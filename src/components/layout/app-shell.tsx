"use client";

import { createContext, useContext } from "react";
import { FloatingGlassNav } from "@/components/layout/floating-glass-nav";
import { QuickActionSheet } from "@/components/quick-add/quick-action-sheet";
import { PrivacyProvider } from "@/hooks/use-privacy-mode";
import { QuickAddSheetProvider } from "@/hooks/use-quick-add-sheet";

export interface AppShellUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

const AppUserContext = createContext<AppShellUser | null>(null);

export function useAppUser(): AppShellUser {
  const user = useContext(AppUserContext);
  if (!user) {
    throw new Error("useAppUser must be used within AppShell.");
  }
  return user;
}

interface AppShellProps {
  user: AppShellUser;
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  return (
    <AppUserContext.Provider value={user}>
      <PrivacyProvider>
        <QuickAddSheetProvider>
          <div className="relative mx-auto min-h-dvh w-full max-w-[460px] px-4 pb-[calc(116px+env(safe-area-inset-bottom))]">
            {children}
          </div>
          <QuickActionSheet />
          <FloatingGlassNav />
        </QuickAddSheetProvider>
      </PrivacyProvider>
    </AppUserContext.Provider>
  );
}
