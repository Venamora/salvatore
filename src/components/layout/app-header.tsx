"use client";

import { useAppUser } from "@/components/layout/app-shell";
import { PrivacyToggle } from "@/components/layout/privacy-toggle";
import { SalvatoreLogo } from "@/components/ui/salvatore-logo";

interface AppHeaderProps {
  title: string;
  subtitle?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppHeader({ title, subtitle }: AppHeaderProps) {
  const user = useAppUser();

  return (
    <header className="flex items-center justify-between gap-3 pt-[calc(env(safe-area-inset-top)+12px)] pb-1">
      <div className="flex min-w-0 items-center gap-2.5">
        <SalvatoreLogo size={36} />
        <div className="min-w-0">
          {subtitle ? (
            <p className="truncate text-[13px] font-medium text-[var(--text-secondary)]">
              {subtitle}
            </p>
          ) : null}
          <h1 className="truncate text-[24px] leading-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <PrivacyToggle />
        <div
          aria-label={user.name}
          title={user.email}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[13px] font-bold text-[var(--accent-primary)] shadow-xs"
        >
          {getInitials(user.name)}
        </div>
      </div>
    </header>
  );
}
