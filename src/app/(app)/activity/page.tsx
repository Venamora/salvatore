"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  Car,
  Coffee,
  ShoppingBasket,
  Utensils,
  Zap,
} from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { TabPageTransition } from "@/components/layout/tab-page-transition";
import { Badge } from "@/components/ui/badge";
import { MoneyText } from "@/components/ui/money-text";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const SAMPLE_GROUPS = [
  {
    dateLabel: "Today",
    dailyTotal: 93_000,
    items: [
      {
        id: "a1",
        merchant: "Kopi Kenangan",
        meta: "GoPay · 14:00",
        amount: 28_000,
        icon: Coffee,
        tint: "#B45309",
      },
      {
        id: "a2",
        merchant: "GrabCar to SCBD",
        meta: "GoPay · 09:15",
        amount: 65_000,
        icon: Car,
        tint: "#007AFF",
      },
    ],
  },
  {
    dateLabel: "Yesterday",
    dailyTotal: 285_000,
    items: [
      {
        id: "a3",
        merchant: "Sate Khas Senayan (Split)",
        meta: "BCA · 19:40 · Your share",
        amount: 100_000,
        icon: Utensils,
        tint: "#F97316",
      },
      {
        id: "a4",
        merchant: "Ranch Market Groceries",
        meta: "BCA · 17:10",
        amount: 185_000,
        icon: ShoppingBasket,
        tint: "#10B981",
      },
    ],
  },
  {
    dateLabel: "12 Dec",
    dailyTotal: 450_000,
    items: [
      {
        id: "a5",
        merchant: "PLN Electricity Token",
        meta: "BCA · 11:05",
        amount: 450_000,
        icon: Zap,
        tint: "#EAB308",
      },
    ],
  },
];

export default function ActivityShellPage() {
  const [mode, setMode] = useState<"transactions" | "analytics">(
    "transactions",
  );

  return (
    <TabPageTransition>
      <main className="flex flex-col gap-5">
      <AppHeader title="Activity" subtitle="December 2026" />

      {/* Segmented Toggle: Transactions | Analytics */}
      <div
        role="tablist"
        aria-label="Activity view mode"
        className="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--surface-subtle)]/80 p-1"
      >
        {(["transactions", "analytics"] as const).map((tab) => {
          const active = mode === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMode(tab)}
              className={cn(
                "relative flex h-10 items-center justify-center rounded-[12px] text-[14px] font-semibold capitalize transition-colors",
                active
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)]",
              )}
            >
              {active ? (
                <motion.span
                  layoutId="activityMode"
                  transition={springs.snappy}
                  className="absolute inset-0 rounded-[12px] bg-[var(--surface-card)] shadow-xs"
                />
              ) : null}
              <span className="relative z-10">{tab}</span>
            </button>
          );
        })}
      </div>

      {mode === "transactions" ? (
        <div className="flex flex-col gap-5">
          {SAMPLE_GROUPS.map((group) => (
            <section key={group.dateLabel}>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-[13px] font-semibold text-[var(--text-secondary)]">
                  {group.dateLabel}
                </h2>
                <MoneyText
                  amount={group.dailyTotal}
                  direction="out"
                  className="text-[13px] font-semibold text-[var(--text-secondary)]"
                />
              </div>

              <div className="divide-y divide-[var(--border-hairline)] rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-3.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: `${item.tint}1A`,
                            color: item.tint,
                          }}
                        >
                          <Icon
                            className="h-[18px] w-[18px]"
                            strokeWidth={1.75}
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold text-[var(--text-primary)]">
                            {item.merchant}
                          </p>
                          <p className="truncate text-[13px] text-[var(--text-secondary)]">
                            {item.meta}
                          </p>
                        </div>
                      </div>

                      <MoneyText
                        amount={item.amount}
                        direction="out"
                        className="shrink-0 text-[15px] font-bold text-[var(--text-primary)]"
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            <BarChart3 className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h2 className="mt-3 text-[16px] font-bold text-[var(--text-primary)]">
            Spending &amp; Cashflow Analytics
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            Category donut breakdown and 6-month Income vs Personal Spend charts
            will be powered by Recharts in Phase 8.
          </p>
          <Badge className="mt-3 rounded-full bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]">
            Preview Shell
          </Badge>
        </section>
      )}
      </main>
    </TabPageTransition>
  );
}
