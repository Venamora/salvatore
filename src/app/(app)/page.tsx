"use client";

import { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Plus,
  ReceiptText,
  Star,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { WalletSheet } from "@/components/dashboard/wallet-sheet";
import { AppHeader } from "@/components/layout/app-header";
import { useAppUser } from "@/components/layout/app-shell";
import { TabPageTransition } from "@/components/layout/tab-page-transition";
import { EditTransactionSheet } from "@/components/transactions/edit-transaction-sheet";
import { TransactionRow } from "@/components/transactions/transaction-row";
import { Button } from "@/components/ui/button";
import { MoneyText } from "@/components/ui/money-text";
import {
  type TransactionDto,
  useDashboard,
  type WalletDto,
} from "@/hooks/use-finance";
import { useQuickAddSheet } from "@/hooks/use-quick-add-sheet";
import { formatMonthLabel, getJakartaMonthKey } from "@/lib/format";
import {
  AppIcon,
  getWalletPresetClass,
  getWalletTypeLabel,
} from "@/lib/icons";

export default function HomeDashboardPage() {
  const user = useAppUser();
  const currentMonth = getJakartaMonthKey();
  const dashboardQuery = useDashboard(currentMonth);
  const { open: openQuickAdd } = useQuickAddSheet();

  const [walletSheetOpen, setWalletSheetOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<WalletDto | null>(null);
  const [selectedTx, setSelectedTx] = useState<TransactionDto | null>(null);

  const firstName = user.name.trim().split(/\s+/)[0] || "there";
  const data = dashboardQuery.data;

  function openAddWallet() {
    setEditingWallet(null);
    setWalletSheetOpen(true);
  }

  function openEditWallet(wallet: WalletDto) {
    setEditingWallet(wallet);
    setWalletSheetOpen(true);
  }

  const netChange = data?.cashflow.netChange ?? 0;

  return (
    <TabPageTransition>
      <main className="relative flex flex-col gap-5">
        {/* Subtle Ocean Blue ambient aura behind Hero Liquid Glass Card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 left-1/2 -z-10 h-44 w-72 -translate-x-1/2 rounded-full bg-[#007AFF]/15 blur-3xl dark:bg-[#0A84FF]/22"
        />

        <AppHeader
          title={`Hi, ${firstName}`}
          subtitle={formatMonthLabel(currentMonth)}
        />

        {/* Hero Net Worth Liquid Glass Card */}
        <section className="glass-hero rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-[var(--text-secondary)]">
              Total Balance
            </span>
            <span className="rounded-full bg-[var(--accent-primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
              Net Worth
            </span>
          </div>

          {dashboardQuery.isLoading ? (
            <div className="mt-2 space-y-2.5">
              <div className="h-9 w-52 animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
              <div className="h-4 w-36 animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
            </div>
          ) : (
            <>
              <p className="mt-1.5 text-[34px] leading-[40px] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
                <MoneyText amount={data?.netWorth ?? 0} />
              </p>

              <p
                className={
                  netChange >= 0
                    ? "mt-2 text-[13px] font-medium text-[var(--semantic-income)]"
                    : "mt-2 text-[13px] font-medium text-[var(--text-secondary)]"
                }
              >
                <MoneyText
                  amount={Math.abs(netChange)}
                  direction={netChange >= 0 ? "in" : "out"}
                />{" "}
                net this month
              </p>
            </>
          )}
        </section>

        {/* Apple Wallet Horizontal Card Carousel */}
        <section aria-label="Wallets">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
              Wallets
            </h2>
            <button
              type="button"
              onClick={openAddWallet}
              className="text-[13px] font-semibold text-[var(--accent-primary)]"
            >
              + Add
            </button>
          </div>

          {dashboardQuery.isLoading ? (
            <div className="-mx-4 flex gap-3 overflow-hidden px-4">
              <div className="h-[124px] w-[210px] shrink-0 animate-pulse rounded-3xl bg-[var(--surface-subtle)]" />
              <div className="h-[124px] w-[210px] shrink-0 animate-pulse rounded-3xl bg-[var(--surface-subtle)]" />
            </div>
          ) : (data?.wallets.length ?? 0) === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                <Wallet className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <p className="mt-3 text-[15px] font-bold text-[var(--text-primary)]">
                No wallets yet
              </p>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Add your first bank, e-wallet, or cash account to start tracking.
              </p>
              <Button
                type="button"
                onClick={openAddWallet}
                className="mt-4 h-10 rounded-full bg-[var(--accent-primary)] px-5 text-[13px] font-semibold text-white hover:opacity-95"
              >
                <Plus className="mr-1.5 h-4 w-4" strokeWidth={2} />
                Create First Wallet
              </Button>
            </div>
          ) : (
            <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {data?.wallets.map((wallet) => {
                const isDefault = wallet.id === data.defaultWalletId;

                return (
                  <button
                    key={wallet.id}
                    type="button"
                    onClick={() => openEditWallet(wallet)}
                    className={`${getWalletPresetClass(wallet.colorPreset)} flex h-[124px] w-[210px] shrink-0 snap-start flex-col justify-between rounded-3xl p-4 text-left shadow-sm transition-transform active:scale-[0.98]`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/18 backdrop-blur-xs">
                        <AppIcon
                          name={wallet.icon}
                          className="h-4 w-4 text-white"
                        />
                      </span>
                      <span className="flex items-center gap-1 rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        {isDefault ? (
                          <Star
                            className="h-3 w-3 fill-white text-white"
                            strokeWidth={1.75}
                          />
                        ) : null}
                        {getWalletTypeLabel(wallet.type)}
                      </span>
                    </div>

                    <div className="w-full">
                      <p className="truncate text-[13px] font-medium text-white/85">
                        {wallet.name}
                      </p>
                      <p className="mt-0.5 text-[18px] leading-[22px] font-bold tracking-[-0.02em] text-white">
                        <MoneyText amount={wallet.balance} />
                      </p>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={openAddWallet}
                aria-label="Add new wallet"
                className="flex h-[124px] w-[140px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-[var(--border-hairline)] bg-[var(--surface-card)]/70 p-4 text-center transition-colors hover:bg-[var(--surface-card)]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                  <Plus className="h-4 w-4" strokeWidth={2} />
                </span>
                <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                  Add Wallet
                </span>
              </button>
            </div>
          )}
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
            {dashboardQuery.isLoading ? (
              <div className="mt-3 h-6 w-24 animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
            ) : (
              <p className="mt-2.5 text-[18px] font-bold tracking-[-0.02em] text-[var(--semantic-income)]">
                <MoneyText
                  amount={data?.cashflow.income ?? 0}
                  direction="in"
                />
              </p>
            )}
          </div>

          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
            <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--text-secondary)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-primary)]">
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
              </span>
              Personal Spend
            </div>
            {dashboardQuery.isLoading ? (
              <div className="mt-3 h-6 w-24 animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
            ) : (
              <p className="mt-2.5 text-[18px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                <MoneyText
                  amount={data?.cashflow.personalSpend ?? 0}
                  direction="out"
                />
              </p>
            )}
          </div>
        </section>

        {/* Conditional Active Receivables Callout Pill */}
        {(data?.receivablesSummary.totalOwed ?? 0) > 0 ? (
          <Link
            href="/receivables"
            prefetch={true}
            transitionTypes={["nav-forward"]}
            className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3.5 transition-colors hover:bg-[var(--surface-elevated)]"
          >
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--semantic-warning)]" />
              <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                {data?.receivablesSummary.contactCount}{" "}
                {data?.receivablesSummary.contactCount === 1
                  ? "friend owes"
                  : "friends owe"}{" "}
                you ·{" "}
                <MoneyText
                  amount={data?.receivablesSummary.totalOwed ?? 0}
                  className="text-[var(--accent-primary)]"
                />
              </p>
            </div>
            <ChevronRight
              className="h-4 w-4 text-[var(--text-tertiary)]"
              strokeWidth={1.75}
            />
          </Link>
        ) : null}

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

          {dashboardQuery.isLoading ? (
            <div className="space-y-2 rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-12 w-full animate-pulse rounded-2xl bg-[var(--surface-subtle)]"
                />
              ))}
            </div>
          ) : (data?.recentTransactions.length ?? 0) === 0 ? (
            <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                <ReceiptText className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <p className="mt-3 text-[15px] font-bold text-[var(--text-primary)]">
                No transactions yet
              </p>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Tap the + button below to record your first expense, income, or
                transfer.
              </p>
              {(data?.wallets.length ?? 0) > 0 ? (
                <Button
                  type="button"
                  onClick={() => openQuickAdd("manual")}
                  className="mt-4 h-10 rounded-full bg-[var(--accent-primary)] px-5 text-[13px] font-semibold text-white hover:opacity-95"
                >
                  Record Transaction
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
              {data?.recentTransactions.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  onSelect={setSelectedTx}
                />
              ))}
            </div>
          )}
        </section>

        <WalletSheet
          open={walletSheetOpen}
          onClose={() => setWalletSheetOpen(false)}
          wallet={editingWallet}
          defaultWalletId={data?.defaultWalletId ?? null}
        />

        <EditTransactionSheet
          transaction={selectedTx}
          onClose={() => setSelectedTx(null)}
        />
      </main>
    </TabPageTransition>
  );
}
