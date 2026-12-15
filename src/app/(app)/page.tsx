"use client";

import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronRight,
  Coffee,
  CreditCard,
  Landmark,
  Plus,
  ShoppingBag,
  Smartphone,
  Utensils,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { AppHeader } from "@/components/layout/app-header";
import { useAppUser } from "@/components/layout/app-shell";
import { TabPageTransition } from "@/components/layout/tab-page-transition";
import { Badge } from "@/components/ui/badge";
import { MoneyText } from "@/components/ui/money-text";

const SAMPLE_WALLETS = [
  {
    id: "bca",
    name: "BCA",
    type: "Bank",
    balance: 18_500_000,
    presetClass: "wallet-ocean-blue",
    icon: Landmark,
  },
  {
    id: "gopay",
    name: "GoPay",
    type: "E-Wallet",
    balance: 4_150_000,
    presetClass: "wallet-aqua-mint",
    icon: Smartphone,
  },
  {
    id: "cash",
    name: "Cash",
    type: "Cash",
    balance: 1_200_000,
    presetClass: "wallet-graphite-cash",
    icon: Wallet,
  },
  {
    id: "cc",
    name: "Visa Card",
    type: "Credit",
    balance: 1_000_000,
    presetClass: "wallet-obsidian-card",
    icon: CreditCard,
  },
];

const SAMPLE_RECENT = [
  {
    id: "tx-1",
    merchant: "Kopi Kenangan",
    meta: "GoPay · 14:00",
    amount: 28_000,
    direction: "out" as const,
    icon: Coffee,
    tint: "#B45309",
  },
  {
    id: "tx-2",
    merchant: "Sate Khas Senayan (Split)",
    meta: "BCA · Yesterday · Your share",
    amount: 100_000,
    direction: "out" as const,
    icon: Utensils,
    tint: "#F97316",
  },
  {
    id: "tx-3",
    merchant: "Budi Settlement",
    meta: "GoPay · Yesterday · Receivable",
    amount: 120_000,
    direction: "in" as const,
    icon: ArrowDownLeft,
    tint: "#16A34A",
  },
  {
    id: "tx-4",
    merchant: "Top Up GoPay",
    meta: "BCA → GoPay · 12 Dec",
    amount: 500_000,
    direction: undefined,
    icon: ArrowLeftRight,
    tint: "#64748B",
  },
  {
    id: "tx-5",
    merchant: "Uniqlo Grand Indonesia",
    meta: "Visa Card · 11 Dec",
    amount: 349_000,
    direction: "out" as const,
    icon: ShoppingBag,
    tint: "#EC4899",
  },
  {
    id: "tx-6",
    merchant: "Fore Coffee",
    meta: "GoPay · 10 Dec",
    amount: 34_000,
    direction: "out" as const,
    icon: Coffee,
    tint: "#B45309",
  },
];

export default function HomeShellPage() {
  const user = useAppUser();
  const firstName = user.name.trim().split(/\s+/)[0] || "there";

  return (
    <TabPageTransition>
      <main className="relative flex flex-col gap-5">
      {/* Subtle Ocean Blue ambient aura behind Hero Liquid Glass Card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 left-1/2 -z-10 h-44 w-72 -translate-x-1/2 rounded-full bg-[#007AFF]/15 blur-3xl dark:bg-[#0A84FF]/22"
      />

      <AppHeader title={`Hi, ${firstName}`} subtitle="December 2026" />

      {/* Hero Net Worth Liquid Glass Card */}
      <section className="glass-hero rounded-3xl p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[var(--text-secondary)]">
            Total Balance
          </span>
          <Badge className="rounded-full bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]">
            Preview · Phase 4 Live
          </Badge>
        </div>

        <p className="mt-1.5 text-[34px] leading-[40px] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
          <MoneyText amount={24_850_000} />
        </p>

        <p className="mt-2 text-[13px] font-medium text-[var(--semantic-income)]">
          <MoneyText amount={3_200_000} direction="in" /> this month
        </p>
      </section>

      {/* Apple Wallet Horizontal Card Carousel */}
      <section aria-label="Wallets">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
            Wallets
          </h2>
          <span className="text-[12px] font-medium text-[var(--text-secondary)]">
            Swipe cards
          </span>
        </div>

        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SAMPLE_WALLETS.map((wallet) => {
            const Icon = wallet.icon;
            return (
              <article
                key={wallet.id}
                className={`${wallet.presetClass} flex h-[124px] w-[210px] shrink-0 snap-start flex-col justify-between rounded-3xl p-4 shadow-sm`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/18 backdrop-blur-xs">
                    <Icon className="h-4 w-4 text-white" strokeWidth={1.75} />
                  </span>
                  <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {wallet.type}
                  </span>
                </div>

                <div>
                  <p className="text-[13px] font-medium text-white/80">
                    {wallet.name}
                  </p>
                  <p className="mt-0.5 text-[18px] leading-[22px] font-bold tracking-[-0.02em] text-white">
                    <MoneyText amount={wallet.balance} />
                  </p>
                </div>
              </article>
            );
          })}

          <div
            aria-label="Add Wallet preview"
            className="flex h-[124px] w-[140px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--surface-card)]/70 p-4 text-center"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
              <Plus className="h-4 w-4" strokeWidth={2} />
            </span>
            <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
              Add Wallet
            </span>
          </div>
        </div>
      </section>

      {/* 2-Column Monthly Cashflow */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--text-secondary)]">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--semantic-income)]/12 text-[var(--semantic-income)]">
              <ArrowDownLeft className="h-4 w-4" strokeWidth={1.75} />
            </span>
            Income
          </div>
          <p className="mt-2.5 text-[18px] font-bold tracking-[-0.02em] text-[var(--semantic-income)]">
            <MoneyText amount={12_000_000} direction="in" />
          </p>
        </div>

        <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--text-secondary)]">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-primary)]">
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
            </span>
            Personal Spend
          </div>
          <p className="mt-2.5 text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            <MoneyText amount={3_420_000} direction="out" />
          </p>
        </div>
      </section>

      {/* Active Receivables Callout Pill */}
      <Link
        href="/receivables"
        prefetch={true}
        transitionTypes={["nav-forward"]}
        className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3.5 transition-colors hover:bg-[var(--surface-elevated)]"
      >
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--semantic-warning)]" />
          <p className="text-[14px] font-semibold text-[var(--text-primary)]">
            3 friends owe you ·{" "}
            <MoneyText
              amount={420_000}
              className="text-[var(--accent-primary)]"
            />
          </p>
        </div>
        <ChevronRight
          className="h-4 w-4 text-[var(--text-tertiary)]"
          strokeWidth={1.75}
        />
      </Link>

      {/* Recent Activity Grouped Card */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
            Recent Activity
          </h2>
          <Link
            href="/activity"
            prefetch={true}
            transitionTypes={["nav-forward"]}
            className="text-[13px] font-semibold text-[var(--accent-primary)]"
          >
            See All
          </Link>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          {SAMPLE_RECENT.map((tx) => {
            const Icon = tx.icon;
            return (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${tx.tint}1A`,
                      color: tx.tint,
                    }}
                  >
                    <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] leading-[20px] font-semibold text-[var(--text-primary)]">
                      {tx.merchant}
                    </p>
                    <p className="truncate text-[13px] text-[var(--text-secondary)]">
                      {tx.meta}
                    </p>
                  </div>
                </div>

                <MoneyText
                  amount={tx.amount}
                  direction={tx.direction}
                  className={
                    tx.direction === "in"
                      ? "shrink-0 text-[15px] font-bold text-[var(--semantic-income)]"
                      : tx.direction === undefined
                        ? "shrink-0 text-[15px] font-bold text-[var(--semantic-transfer)]"
                        : "shrink-0 text-[15px] font-bold text-[var(--text-primary)]"
                  }
                />
              </div>
            );
          })}
        </div>
      </section>
      </main>
    </TabPageTransition>
  );
}
