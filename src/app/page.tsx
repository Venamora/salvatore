"use client";

import { Moon, Plus, Sparkles, Sun, Wallet } from "lucide-react";
import { useTheme } from "next-themes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIdr, formatSignedIdr } from "@/lib/format";

export default function PhaseZeroStarterPage() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-[460px] flex-col gap-5 px-4 pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(116px+env(safe-area-inset-bottom))]">
      {/* Subtle Ocean Blue ambient aura behind hero card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 left-1/2 -z-10 h-44 w-72 -translate-x-1/2 rounded-full bg-[#007AFF]/15 blur-3xl dark:bg-[#0A84FF]/22"
      />

      <header className="flex items-center justify-between">
        <div>
          <p className="text-[13px] font-medium text-[var(--text-secondary)]">
            Phase 0 · Foundation Ready
          </p>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Salvatore
          </h1>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Toggle color theme"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className="glass-nav h-10 w-10 rounded-full"
        >
          <Sun className="hidden h-5 w-5 dark:block" strokeWidth={1.75} />
          <Moon className="block h-5 w-5 dark:hidden" strokeWidth={1.75} />
        </Button>
      </header>

      {/* Hero Liquid Glass Token Verification */}
      <section className="glass-hero rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-[var(--text-secondary)]">
            Total Balance (Sample)
          </span>
          <Badge className="rounded-full bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]">
            <Sparkles className="mr-1 h-3 w-3" strokeWidth={1.75} />
            Liquid Glass
          </Badge>
        </div>
        <p className="mt-1.5 text-[34px] leading-[40px] font-extrabold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
          {formatIdr(24_850_000)}
        </p>
        <p className="mt-2 text-[13px] font-medium tabular-nums text-[var(--semantic-income)]">
          {formatSignedIdr(3_200_000, "in")} this month
        </p>
      </section>

      {/* Solid Surface Token Verification */}
      <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
            Design Token Check
          </h2>
          <Wallet
            className="h-4 w-4 text-[var(--text-secondary)]"
            strokeWidth={1.75}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="wallet-ocean-blue rounded-2xl p-3">
            <p className="text-[11px] font-semibold opacity-80">Ocean</p>
            <p className="mt-1 text-[13px] font-bold tabular-nums">
              {formatIdr(18_500_000)}
            </p>
          </div>
          <div className="wallet-aqua-mint rounded-2xl p-3">
            <p className="text-[11px] font-semibold opacity-80">Aqua</p>
            <p className="mt-1 text-[13px] font-bold tabular-nums">
              {formatIdr(4_150_000)}
            </p>
          </div>
          <div className="wallet-obsidian-card rounded-2xl p-3">
            <p className="text-[11px] font-semibold opacity-80">Obsidian</p>
            <p className="mt-1 text-[13px] font-bold tabular-nums">
              {formatIdr(2_200_000)}
            </p>
          </div>
        </div>
      </section>

      {/* Glass Nav & Elevated FAB Material Preview */}
      <section className="mt-auto pt-4">
        <p className="mb-5 text-center text-[12px] font-medium text-[var(--text-secondary)]">
          Liquid Glass Navbar &amp; FAB Material Preview (wired in Phase 3)
        </p>
        <div className="glass-nav mx-auto flex h-[62px] max-w-[340px] items-center justify-center rounded-full px-4">
          <div
            aria-label="Center orb material preview"
            className="glass-fab flex h-[54px] w-[54px] -translate-y-3.5 items-center justify-center rounded-full text-white"
          >
            <Plus className="h-6 w-6" strokeWidth={2.2} />
          </div>
        </div>
      </section>
    </main>
  );
}
