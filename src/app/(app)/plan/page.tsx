"use client";

import { useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { Monitor, Moon, Repeat, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { AppHeader } from "@/components/layout/app-header";
import { useAppUser } from "@/components/layout/app-shell";
import { TabPageTransition } from "@/components/layout/tab-page-transition";
import { ShortcutsSetupCard } from "@/components/plan/shortcuts-setup-card";
import { Badge } from "@/components/ui/badge";
import { MoneyText } from "@/components/ui/money-text";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const SAMPLE_BUDGETS = [
  {
    id: "b1",
    category: "Food & Drink",
    spent: 1_600_000,
    limit: 2_500_000,
    percent: 64,
  },
  {
    id: "b2",
    category: "Coffee",
    spent: 425_000,
    limit: 500_000,
    percent: 85,
  },
  {
    id: "b3",
    category: "Shopping",
    spent: 1_080_000,
    limit: 1_000_000,
    percent: 108,
  },
];

const SAMPLE_RECURRING = [
  {
    id: "r1",
    merchant: "Monthly Salary",
    schedule: "Every 25th · BCA",
    amount: 12_000_000,
    direction: "in" as const,
  },
  {
    id: "r2",
    merchant: "Spotify Premium",
    schedule: "Every 1st · GoPay",
    amount: 54_990,
    direction: "out" as const,
  },
];

const THEME_OPTIONS = [
  { id: "system", label: "System", icon: Monitor },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
] as const;

const emptySubscribe = () => () => {};

export default function PlanShellPage() {
  const user = useAppUser();
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const activeTheme = mounted ? (theme ?? "system") : "system";

  return (
    <TabPageTransition>
      <main className="flex flex-col gap-5">
      <AppHeader title="Plan" subtitle="Budgets, recurring & settings" />

      {/* Monthly Budgets Preview */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
            Monthly Budgets
          </h2>
          <Badge className="rounded-full bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]">
            Preview · Phase 8 Live
          </Badge>
        </div>

        <div className="flex flex-col gap-3">
          {SAMPLE_BUDGETS.map((budget) => {
            const barColor =
              budget.percent >= 100
                ? "bg-[var(--semantic-expense)]"
                : budget.percent >= 80
                  ? "bg-[var(--semantic-warning)]"
                  : "bg-[var(--accent-primary)]";

            return (
              <div
                key={budget.id}
                className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-[var(--text-primary)]">
                    {budget.category}
                  </span>
                  <span className="text-[12px] font-semibold tabular-nums text-[var(--text-secondary)]">
                    {budget.percent}% used
                  </span>
                </div>

                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${Math.min(budget.percent, 100)}%` }}
                  />
                </div>

                <p className="mt-2 text-[13px] text-[var(--text-secondary)]">
                  <MoneyText
                    amount={budget.spent}
                    className="font-semibold text-[var(--text-primary)]"
                  />{" "}
                  of <MoneyText amount={budget.limit} />
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recurring Preview */}
      <section>
        <h2 className="mb-3 text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
          Recurring Rules
        </h2>
        <div className="divide-y divide-[var(--border-hairline)] rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          {SAMPLE_RECURRING.map((rule) => (
            <div
              key={rule.id}
              className="flex items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                  <Repeat className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-[var(--text-primary)]">
                    {rule.merchant}
                  </p>
                  <p className="truncate text-[13px] text-[var(--text-secondary)]">
                    {rule.schedule}
                  </p>
                </div>
              </div>
              <MoneyText
                amount={rule.amount}
                direction={rule.direction}
                className={
                  rule.direction === "in"
                    ? "shrink-0 text-[15px] font-bold text-[var(--semantic-income)]"
                    : "shrink-0 text-[15px] font-bold text-[var(--text-primary)]"
                }
              />
            </div>
          ))}
        </div>
      </section>

      {/* Settings Section (iOS Shortcuts, Appearance Switcher & Account Sign Out) */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
          Settings
        </h2>

        <ShortcutsSetupCard />

        <div className="flex flex-col gap-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
          <div>
            <p className="text-[14px] font-semibold text-[var(--text-primary)]">
              Appearance
            </p>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Automatically follows your iPhone or choose manually
            </p>

            <div
              role="radiogroup"
              aria-label="Color theme"
              className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-[var(--surface-subtle)]/80 p-1"
            >
              {THEME_OPTIONS.map((option) => {
                const selected = activeTheme === option.id;
                const Icon = option.icon;

                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setTheme(option.id)}
                    className={cn(
                      "relative flex h-10 items-center justify-center gap-1.5 rounded-[12px] text-[13px] font-semibold transition-colors",
                      selected
                        ? "text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)]",
                    )}
                  >
                    {selected ? (
                      <motion.span
                        layoutId="appearancePill"
                        transition={springs.snappy}
                        className="absolute inset-0 rounded-[12px] bg-[var(--surface-card)] shadow-xs"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        "relative z-10 h-4 w-4",
                        selected ? "text-[var(--accent-primary)]" : "",
                      )}
                      strokeWidth={1.75}
                    />
                    <span className="relative z-10">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-4">
            <div className="min-w-0 pr-3">
              <p className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                {user.name}
              </p>
              <p className="truncate text-[12px] text-[var(--text-secondary)]">
                {user.email}
              </p>
            </div>
            <SignOutButton />
          </div>
        </div>
      </section>
      </main>
    </TabPageTransition>
  );
}
