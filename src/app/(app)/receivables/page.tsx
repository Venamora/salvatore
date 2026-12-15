"use client";

import { ChevronRight, Link2 } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { TabPageTransition } from "@/components/layout/tab-page-transition";
import { Badge } from "@/components/ui/badge";
import { MoneyText } from "@/components/ui/money-text";

const SAMPLE_CONTACTS = [
  {
    id: "c1",
    name: "Budi Santoso",
    initials: "BS",
    billsLabel: "2 unpaid bills",
    amount: 215_000,
    status: "UNPAID" as const,
  },
  {
    id: "c2",
    name: "Andi Pratama",
    initials: "AP",
    billsLabel: "1 partially paid bill",
    amount: 125_000,
    status: "PARTIAL" as const,
  },
  {
    id: "c3",
    name: "Citra Dewi",
    initials: "CD",
    billsLabel: "1 unpaid bill",
    amount: 80_000,
    status: "UNPAID" as const,
  },
  {
    id: "c4",
    name: "Dimas Putra",
    initials: "DP",
    billsLabel: "Settled 10 Dec",
    amount: 0,
    status: "PAID" as const,
  },
];

export default function ReceivablesShellPage() {
  return (
    <TabPageTransition>
      <main className="relative flex flex-col gap-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 left-1/2 -z-10 h-40 w-64 -translate-x-1/2 rounded-full bg-[#007AFF]/14 blur-3xl dark:bg-[#0A84FF]/20"
      />

      <AppHeader title="Receivables" subtitle="Split-bill tracker" />

      {/* Total Outstanding Hero Glass Card */}
      <section className="glass-hero rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-[var(--text-secondary)]">
            Total Owed to You
          </span>
          <Badge className="rounded-full bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]">
            Preview · Phase 7 Live
          </Badge>
        </div>

        <p className="mt-1.5 text-[32px] leading-[38px] font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
          <MoneyText amount={420_000} />
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)]">
          <Link2
            className="h-3.5 w-3.5 text-[var(--accent-primary)]"
            strokeWidth={1.75}
          />
          Public /owe/[token] links &amp; WA copy arrive in Phase 7
        </p>
      </section>

      {/* Sample Contact Rows */}
      <section>
        <h2 className="mb-3 text-[16px] font-bold tracking-[-0.01em] text-[var(--text-primary)]">
          Contacts
        </h2>

        <div className="divide-y divide-[var(--border-hairline)] rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)]">
          {SAMPLE_CONTACTS.map((contact) => (
            <div
              key={contact.id}
              className="flex items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary-soft)] text-[13px] font-bold text-[var(--accent-primary)]">
                  {contact.initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold text-[var(--text-primary)]">
                    {contact.name}
                  </p>
                  <p className="truncate text-[13px] text-[var(--text-secondary)]">
                    {contact.billsLabel}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <div className="text-right">
                  {contact.amount > 0 ? (
                    <MoneyText
                      amount={contact.amount}
                      className="text-[15px] font-bold text-[var(--text-primary)]"
                    />
                  ) : (
                    <span className="text-[13px] font-semibold text-[var(--semantic-income)]">
                      Settled
                    </span>
                  )}
                  <div className="mt-0.5">
                    <span
                      className={
                        contact.status === "PAID"
                          ? "rounded-full bg-[var(--semantic-income)]/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--semantic-income)]"
                          : contact.status === "PARTIAL"
                            ? "rounded-full bg-[var(--semantic-warning)]/14 px-2 py-0.5 text-[10px] font-semibold text-[var(--semantic-warning)]"
                            : "rounded-full bg-[var(--accent-primary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]"
                      }
                    >
                      {contact.status}
                    </span>
                  </div>
                </div>
                <ChevronRight
                  className="h-4 w-4 text-[var(--text-tertiary)]"
                  strokeWidth={1.75}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
      </main>
    </TabPageTransition>
  );
}
