"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Loader2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCategories,
  useCreateTransaction,
  useWallets,
} from "@/hooks/use-finance";
import {
  formatIdr,
  fromJakartaDatetimeLocal,
  toJakartaDatetimeLocal,
} from "@/lib/format";
import { AppIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { MANUAL_TRANSACTION_TYPES } from "@/lib/validation/finance";

type ManualTxType = (typeof MANUAL_TRANSACTION_TYPES)[number];

interface ManualTxFormProps {
  initialMerchantText?: string | null;
  onSuccess?: () => void;
}

function parsePositiveDigits(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return 0;
  const num = Number.parseInt(digits, 10);
  return Number.isFinite(num) ? num : 0;
}

export function ManualTxForm({
  initialMerchantText,
  onSuccess,
}: ManualTxFormProps) {
  const walletsQuery = useWallets(false);
  const categoriesQuery = useCategories();
  const createTx = useCreateTransaction();

  const activeWallets = useMemo(
    () => walletsQuery.data?.wallets ?? [],
    [walletsQuery.data?.wallets],
  );
  const defaultWalletId = walletsQuery.data?.defaultWalletId ?? null;
  const allCategories = useMemo(
    () => categoriesQuery.data?.categories ?? [],
    [categoriesQuery.data?.categories],
  );

  const [type, setType] = useState<ManualTxType>("expense");
  const [amountInput, setAmountInput] = useState("");
  const [feeInput, setFeeInput] = useState("");
  const [selectedWalletId, setSelectedWalletId] = useState<string>("");
  const [selectedToWalletId, setSelectedToWalletId] = useState<string>("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [merchant, setMerchant] = useState(initialMerchantText ?? "");
  const [note, setNote] = useState("");
  const [occurredAtLocal, setOccurredAtLocal] = useState(() =>
    toJakartaDatetimeLocal(new Date()),
  );

  const effectiveWalletId = useMemo(() => {
    if (selectedWalletId && activeWallets.some((w) => w.id === selectedWalletId)) {
      return selectedWalletId;
    }
    if (defaultWalletId && activeWallets.some((w) => w.id === defaultWalletId)) {
      return defaultWalletId;
    }
    return activeWallets[0]?.id ?? "";
  }, [selectedWalletId, defaultWalletId, activeWallets]);

  const effectiveToWalletId = useMemo(() => {
    if (
      selectedToWalletId &&
      selectedToWalletId !== effectiveWalletId &&
      activeWallets.some((w) => w.id === selectedToWalletId)
    ) {
      return selectedToWalletId;
    }
    return activeWallets.find((w) => w.id !== effectiveWalletId)?.id ?? "";
  }, [selectedToWalletId, effectiveWalletId, activeWallets]);

  const filteredCategories = useMemo(() => {
    if (type === "transfer") return [];
    return allCategories.filter((c) => c.type === type);
  }, [allCategories, type]);

  const effectiveCategoryId = useMemo(() => {
    if (type === "transfer") return "";
    if (
      selectedCategoryId &&
      filteredCategories.some((c) => c.id === selectedCategoryId)
    ) {
      return selectedCategoryId;
    }
    return filteredCategories[0]?.id ?? "";
  }, [type, selectedCategoryId, filteredCategories]);

  const enteredAmount = parsePositiveDigits(amountInput);
  const transferFee = type === "transfer" ? parsePositiveDigits(feeInput) : 0;
  const totalCashAmount =
    type === "transfer" ? enteredAmount + transferFee : enteredAmount;

  const sourceWallet = activeWallets.find((w) => w.id === effectiveWalletId);
  const destWallet = activeWallets.find((w) => w.id === effectiveToWalletId);

  if (walletsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] py-10 text-[13px] text-[var(--text-secondary)]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={1.75} />
        Loading wallets...
      </div>
    );
  }

  if (activeWallets.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
          <Wallet className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <p className="mt-3 text-[15px] font-bold text-[var(--text-primary)]">
          Create a wallet first
        </p>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Add at least one wallet (like BCA, GoPay, or Cash) on Home before
          recording transactions.
        </p>
      </div>
    );
  }

  const canSubmitTransfer =
    type !== "transfer" ||
    (activeWallets.length >= 2 &&
      Boolean(effectiveToWalletId) &&
      effectiveToWalletId !== effectiveWalletId);

  const defaultMerchant =
    type === "transfer" && sourceWallet && destWallet
      ? `Transfer ${sourceWallet.name} → ${destWallet.name}`
      : "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (enteredAmount <= 0 || !effectiveWalletId) return;
    if (type === "transfer" && !canSubmitTransfer) return;

    const finalMerchant = merchant.trim() || defaultMerchant;
    if (!finalMerchant) return;

    await createTx.mutateAsync({
      type,
      walletId: effectiveWalletId,
      toWalletId: type === "transfer" ? effectiveToWalletId : null,
      categoryId: type === "transfer" ? null : effectiveCategoryId || null,
      cashAmount: totalCashAmount,
      transferFee,
      merchant: finalMerchant,
      note: note.trim() || null,
      occurredAt: fromJakartaDatetimeLocal(occurredAtLocal),
    });

    setAmountInput("");
    setFeeInput("");
    setMerchant("");
    setNote("");
    setOccurredAtLocal(toJakartaDatetimeLocal(new Date()));
    onSuccess?.();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      {/* Sub-mode: Expense | Income | Transfer */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--surface-subtle)]/80 p-1">
        {(["expense", "income", "transfer"] as const).map((mode) => {
          const active = type === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setType(mode)}
              className={cn(
                "h-9 rounded-[11px] text-[13px] font-semibold capitalize transition-colors",
                active
                  ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)]",
              )}
            >
              {mode}
            </button>
          );
        })}
      </div>

      {/* Big Numeric IDR Amount */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3">
        <label
          htmlFor="manual-amount"
          className="block text-[12px] font-semibold text-[var(--text-secondary)]"
        >
          {type === "transfer" ? "Transfer Amount (IDR)" : "Amount (IDR)"}
        </label>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-[18px] font-bold text-[var(--text-secondary)]">
            Rp
          </span>
          <input
            id="manual-amount"
            type="text"
            inputMode="numeric"
            value={amountInput}
            onChange={(e) =>
              setAmountInput(e.target.value.replace(/[^0-9]/g, ""))
            }
            placeholder="0"
            required
            className="w-full bg-transparent text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] tabular-nums text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
          />
        </div>
        {enteredAmount > 0 ? (
          <p className="mt-1 text-[12px] font-medium tabular-nums text-[var(--text-secondary)]">
            {formatIdr(enteredAmount)}
          </p>
        ) : null}
      </div>

      {/* Source Wallet Selector */}
      <div>
        <span className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
          {type === "transfer"
            ? "From Wallet"
            : type === "income"
              ? "To Wallet"
              : "Wallet"}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {activeWallets.map((wallet) => {
            const active = wallet.id === effectiveWalletId;
            return (
              <button
                key={wallet.id}
                type="button"
                onClick={() => setSelectedWalletId(wallet.id)}
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                    : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)]",
                )}
              >
                {wallet.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Destination Wallet + Admin Fee (Transfer only) */}
      {type === "transfer" ? (
        activeWallets.length < 2 ? (
          <p className="rounded-2xl border border-[var(--semantic-warning)]/30 bg-[var(--semantic-warning)]/10 px-3.5 py-2.5 text-[12px] font-medium text-[var(--semantic-warning)]">
            Add at least 2 wallets to record a transfer.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <div>
              <span className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
                To Wallet
              </span>
              <div className="flex flex-wrap gap-1.5">
                {activeWallets
                  .filter((w) => w.id !== effectiveWalletId)
                  .map((wallet) => {
                    const active = wallet.id === effectiveToWalletId;
                    return (
                      <button
                        key={wallet.id}
                        type="button"
                        onClick={() => setSelectedToWalletId(wallet.id)}
                        className={cn(
                          "flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
                          active
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                            : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)]",
                        )}
                      >
                        {wallet.name}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div>
              <label
                htmlFor="manual-fee"
                className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]"
              >
                Admin Fee (Optional, IDR)
              </label>
              <Input
                id="manual-fee"
                type="text"
                inputMode="numeric"
                value={feeInput}
                onChange={(e) =>
                  setFeeInput(e.target.value.replace(/[^0-9]/g, ""))
                }
                placeholder="0"
                className="h-11 rounded-[14px] bg-[var(--surface-card)] px-3.5 text-[15px] font-semibold tabular-nums"
              />
              {enteredAmount > 0 && sourceWallet && destWallet ? (
                <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[12px] tabular-nums text-[var(--text-secondary)]">
                  <span>
                    {sourceWallet.name}:{" "}
                    <strong className="text-[var(--text-primary)]">
                      -{formatIdr(totalCashAmount)}
                    </strong>
                  </span>
                  <ArrowRight className="h-3 w-3" strokeWidth={2} />
                  <span>
                    {destWallet.name}:{" "}
                    <strong className="text-[var(--semantic-income)]">
                      +{formatIdr(enteredAmount)}
                    </strong>
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        )
      ) : null}

      {/* Category Selector (Expense / Income only) */}
      {type !== "transfer" && filteredCategories.length > 0 ? (
        <div>
          <span className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
            Category
          </span>
          <div className="flex flex-wrap gap-1.5">
            {filteredCategories.map((cat) => {
              const active = cat.id === effectiveCategoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={cn(
                    "flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition-colors",
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)]",
                  )}
                >
                  <AppIcon name={cat.icon} className="h-3.5 w-3.5" />
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Merchant & Date/Time */}
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label
            htmlFor="manual-merchant"
            className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]"
          >
            {type === "transfer"
              ? "Label (Optional)"
              : type === "income"
                ? "Source / Title"
                : "Merchant / Title"}
          </label>
          <Input
            id="manual-merchant"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder={
              type === "transfer"
                ? defaultMerchant || "Top Up GoPay"
                : type === "income"
                  ? "e.g. Monthly Salary"
                  : "e.g. Kopi Kenangan"
            }
            required={type !== "transfer"}
            maxLength={120}
            className="h-11 rounded-[14px] bg-[var(--surface-card)] px-3.5 text-[15px]"
          />
        </div>

        <div>
          <label
            htmlFor="manual-datetime"
            className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]"
          >
            Date &amp; Time (WIB)
          </label>
          <Input
            id="manual-datetime"
            type="datetime-local"
            value={occurredAtLocal}
            onChange={(e) => setOccurredAtLocal(e.target.value)}
            required
            className="h-11 rounded-[14px] bg-[var(--surface-card)] px-3.5 text-[14px] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="manual-note"
            className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]"
          >
            Note (Optional)
          </label>
          <Input
            id="manual-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add extra detail..."
            maxLength={500}
            className="h-11 rounded-[14px] bg-[var(--surface-card)] px-3.5 text-[14px]"
          />
        </div>
      </div>

      <Button
        type="submit"
        disabled={
          createTx.isPending ||
          enteredAmount <= 0 ||
          !canSubmitTransfer ||
          (type !== "transfer" && !merchant.trim())
        }
        className="mt-1 h-12 w-full rounded-2xl bg-[var(--accent-primary)] text-[15px] font-semibold text-white hover:opacity-95"
      >
        {createTx.isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={2} />
        ) : null}
        Save {type === "transfer" ? "Transfer" : type === "income" ? "Income" : "Expense"}
      </Button>
    </form>
  );
}
