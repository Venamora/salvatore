"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ReceiptText,
  Search,
  X,
} from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { TabPageTransition } from "@/components/layout/tab-page-transition";
import { EditTransactionSheet } from "@/components/transactions/edit-transaction-sheet";
import { TransactionRow } from "@/components/transactions/transaction-row";
import { Badge } from "@/components/ui/badge";
import { MoneyText } from "@/components/ui/money-text";
import {
  type TransactionDto,
  useCategories,
  useTransactions,
  useWallets,
} from "@/hooks/use-finance";
import {
  formatMonthLabel,
  formatRelativeJakartaDay,
  getJakartaDateKey,
  getJakartaMonthKey,
  shiftMonthKey,
} from "@/lib/format";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

type TypeFilter = "all" | "expense" | "income" | "transfer";

export default function ActivityPage() {
  const [mode, setMode] = useState<"transactions" | "analytics">(
    "transactions",
  );
  const [month, setMonth] = useState(() => getJakartaMonthKey());
  const [search, setSearch] = useState("");
  const [walletId, setWalletId] = useState<string>("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [selectedTx, setSelectedTx] = useState<TransactionDto | null>(null);

  const walletsQuery = useWallets(true);
  const categoriesQuery = useCategories();
  const txQuery = useTransactions({
    month,
    walletId: walletId || undefined,
    categoryId: categoryId || undefined,
    type: typeFilter === "all" ? undefined : typeFilter,
    search: search.trim() || undefined,
  });

  const wallets = walletsQuery.data?.wallets ?? [];
  const categories = categoriesQuery.data?.categories ?? [];
  const txList = useMemo(
    () => txQuery.data?.transactions ?? [],
    [txQuery.data?.transactions],
  );

  const groupedByDay = useMemo(() => {
    const groups = new Map<
      string,
      { dateKey: string; dailyPersonalSpend: number; items: TransactionDto[] }
    >();

    for (const tx of txList) {
      const dateKey = getJakartaDateKey(new Date(tx.occurredAt));
      const existing = groups.get(dateKey);
      const spendContribution =
        tx.type === "expense" || tx.type === "transfer" ? tx.personalAmount : 0;

      if (existing) {
        existing.items.push(tx);
        existing.dailyPersonalSpend += spendContribution;
      } else {
        groups.set(dateKey, {
          dateKey,
          dailyPersonalSpend: spendContribution,
          items: [tx],
        });
      }
    }

    return [...groups.values()];
  }, [txList]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(walletId) ||
    Boolean(categoryId) ||
    typeFilter !== "all";

  function clearFilters() {
    setSearch("");
    setWalletId("");
    setCategoryId("");
    setTypeFilter("all");
  }

  return (
    <TabPageTransition>
      <main className="flex flex-col gap-4">
        <AppHeader title="Activity" subtitle={formatMonthLabel(month)} />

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

        {/* Month Switcher Pill */}
        <div className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2 py-1.5">
          <button
            type="button"
            onClick={() => setMonth((prev) => shiftMonthKey(prev, -1))}
            aria-label="Previous month"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2} />
          </button>

          <span className="text-[14px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
            {formatMonthLabel(month)}
          </span>

          <button
            type="button"
            onClick={() => setMonth((prev) => shiftMonthKey(prev, 1))}
            aria-label="Next month"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        {mode === "transactions" ? (
          <div className="flex flex-col gap-4">
            {/* Search & Filters */}
            <div className="flex flex-col gap-2.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search merchant or note..."
                  className="h-11 w-full rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-card)] pr-9 pl-10 text-[14px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent-primary)]"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-tertiary)]"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                ) : null}
              </div>

              {/* Type filter pills */}
              <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {(["all", "expense", "income", "transfer"] as const).map(
                  (t) => {
                    const active = typeFilter === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTypeFilter(t)}
                        className={cn(
                          "h-8 shrink-0 rounded-full border px-3 text-[12px] font-semibold capitalize transition-colors",
                          active
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                            : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)]",
                        )}
                      >
                        {t}
                      </button>
                    );
                  },
                )}

                {wallets.length > 0 ? (
                  <select
                    aria-label="Filter by wallet"
                    value={walletId}
                    onChange={(e) => setWalletId(e.target.value)}
                    className={cn(
                      "h-8 shrink-0 rounded-full border px-3 text-[12px] font-semibold outline-none",
                      walletId
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)]",
                    )}
                  >
                    <option value="">All Wallets</option>
                    {wallets.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                ) : null}

                {categories.length > 0 ? (
                  <select
                    aria-label="Filter by category"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className={cn(
                      "h-8 shrink-0 rounded-full border px-3 text-[12px] font-semibold outline-none",
                      categoryId
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)]",
                    )}
                  >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                ) : null}

                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-8 shrink-0 rounded-full bg-[var(--surface-subtle)] px-3 text-[12px] font-semibold text-[var(--text-primary)]"
                  >
                    Reset
                  </button>
                ) : null}
              </div>
            </div>

            {/* Daily Grouped Transactions */}
            {txQuery.isLoading ? (
              <div className="space-y-2 rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-12 w-full animate-pulse rounded-2xl bg-[var(--surface-subtle)]"
                  />
                ))}
              </div>
            ) : groupedByDay.length === 0 ? (
              <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-6 text-center">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                  <ReceiptText className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <p className="mt-3 text-[15px] font-bold text-[var(--text-primary)]">
                  {hasActiveFilters
                    ? "No matching transactions"
                    : `No activity in ${formatMonthLabel(month)}`}
                </p>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  {hasActiveFilters
                    ? "Try adjusting your search or filter selections."
                    : "Tap the + button below to record an expense, income, or transfer."}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                {groupedByDay.map((group) => (
                  <section key={group.dateKey}>
                    <div className="mb-2 flex items-center justify-between px-1">
                      <h2 className="text-[13px] font-semibold text-[var(--text-secondary)]">
                        {formatRelativeJakartaDay(group.dateKey)}
                      </h2>
                      {group.dailyPersonalSpend > 0 ? (
                        <MoneyText
                          amount={group.dailyPersonalSpend}
                          direction="out"
                          className="text-[13px] font-semibold text-[var(--text-secondary)]"
                        />
                      ) : null}
                    </div>

                    <div className="divide-y divide-[var(--border-hairline)] overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
                      {group.items.map((tx) => (
                        <TransactionRow
                          key={tx.id}
                          transaction={tx}
                          onSelect={setSelectedTx}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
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
              Category donut breakdown and 6-month Income vs Personal Spend
              charts will be powered by Recharts in Phase 8.
            </p>
            <Badge className="mt-3 rounded-full bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]">
              Coming in Phase 8
            </Badge>
          </section>
        )}

        <EditTransactionSheet
          transaction={selectedTx}
          onClose={() => setSelectedTx(null)}
        />
      </main>
    </TabPageTransition>
  );
}
