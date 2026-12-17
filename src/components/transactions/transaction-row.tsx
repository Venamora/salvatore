"use client";

import { MoneyText } from "@/components/ui/money-text";
import type { TransactionDto } from "@/hooks/use-finance";
import { formatIdr, formatJakartaTime } from "@/lib/format";
import { AppIcon } from "@/lib/icons";

interface TransactionRowProps {
  transaction: TransactionDto;
  onSelect: (transaction: TransactionDto) => void;
}

export function TransactionRow({
  transaction,
  onSelect,
}: TransactionRowProps) {
  const timeStr = formatJakartaTime(transaction.occurredAt);
  const walletName = transaction.wallet?.name ?? "Wallet";
  const toWalletName = transaction.toWallet?.name;

  let iconName: string | null | undefined = transaction.category?.icon;
  let tint = transaction.category?.color ?? "#64748B";
  let meta = `${walletName} · ${timeStr}`;

  if (transaction.type === "transfer") {
    iconName = "arrow-left-right";
    tint = "#64748B";
    meta = toWalletName
      ? `${walletName} → ${toWalletName} · ${timeStr}`
      : `${walletName} · ${timeStr}`;
    if (transaction.transferFee > 0) {
      meta += ` · Fee ${formatIdr(transaction.transferFee)}`;
    }
  } else if (transaction.type === "receivable_settlement") {
    iconName = "arrow-down-left";
    tint = "#16A34A";
    meta = `${walletName} · ${timeStr} · Receivable`;
  } else if (transaction.isSplitBill) {
    meta = `${walletName} · ${timeStr} · Your share`;
  }

  const displayAmount =
    transaction.type === "transfer"
      ? Math.max(0, transaction.cashAmount - transaction.transferFee)
      : transaction.isSplitBill
        ? transaction.personalAmount
        : transaction.cashAmount;

  const direction: "in" | "out" | undefined =
    transaction.type === "income" ||
    transaction.type === "receivable_settlement"
      ? "in"
      : transaction.type === "expense"
        ? "out"
        : undefined;

  const amountColorClass =
    direction === "in"
      ? "text-[var(--semantic-income)]"
      : direction === undefined
        ? "text-[var(--semantic-transfer)]"
        : "text-[var(--text-primary)]";

  return (
    <button
      type="button"
      onClick={() => onSelect(transaction)}
      className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors active:bg-[var(--surface-subtle)]/50"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: `${tint}1A`,
            color: tint,
          }}
        >
          <AppIcon name={iconName} className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] leading-[20px] font-semibold text-[var(--text-primary)]">
            {transaction.merchant}
          </p>
          <p className="truncate text-[13px] text-[var(--text-secondary)]">
            {meta}
          </p>
        </div>
      </div>

      <MoneyText
        amount={displayAmount}
        direction={direction}
        className={`shrink-0 text-[15px] font-bold ${amountColorClass}`}
      />
    </button>
  );
}
