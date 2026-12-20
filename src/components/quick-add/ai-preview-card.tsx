"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCategories,
  useCreateTransaction,
  useWallets,
} from "@/hooks/use-finance";
import type { ParseTextResult } from "@/lib/ai/schemas";
import {
  formatIdr,
  fromJakartaDatetimeLocal,
  toJakartaDatetimeLocal,
} from "@/lib/format";
import { AppIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import type { MANUAL_TRANSACTION_TYPES } from "@/lib/validation/finance";

type EditableType = (typeof MANUAL_TRANSACTION_TYPES)[number];

interface AiPreviewCardProps {
  result: ParseTextResult;
  rawInput: string;
  onReset: () => void;
  onSaved: () => void;
}

function parsePositiveDigits(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return 0;
  const num = Number.parseInt(digits, 10);
  return Number.isFinite(num) ? num : 0;
}

export function AiPreviewCard({
  result,
  rawInput,
  onReset,
  onSaved,
}: AiPreviewCardProps) {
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

  const [type, setType] = useState<EditableType>(result.draft.type);
  const [amountInput, setAmountInput] = useState(
    result.draft.amount > 0 ? String(result.draft.amount) : "",
  );
  const [feeInput, setFeeInput] = useState(
    result.draft.transferFee > 0 ? String(result.draft.transferFee) : "",
  );
  const [merchant, setMerchant] = useState(result.draft.merchant);
  const [walletId, setWalletId] = useState(result.draft.walletId ?? "");
  const [toWalletId, setToWalletId] = useState(result.draft.toWalletId ?? "");
  const [categoryId, setCategoryId] = useState(result.draft.categoryId ?? "");
  const [occurredAtLocal, setOccurredAtLocal] = useState(() =>
    toJakartaDatetimeLocal(result.draft.occurredAt),
  );
  const [note, setNote] = useState(result.draft.note ?? "");

  const effectiveWalletId = useMemo(() => {
    if (walletId && activeWallets.some((w) => w.id === walletId)) {
      return walletId;
    }
    if (defaultWalletId && activeWallets.some((w) => w.id === defaultWalletId)) {
      return defaultWalletId;
    }
    return activeWallets[0]?.id ?? "";
  }, [walletId, defaultWalletId, activeWallets]);

  const effectiveToWalletId = useMemo(() => {
    if (
      toWalletId &&
      toWalletId !== effectiveWalletId &&
      activeWallets.some((w) => w.id === toWalletId)
    ) {
      return toWalletId;
    }
    return activeWallets.find((w) => w.id !== effectiveWalletId)?.id ?? "";
  }, [toWalletId, effectiveWalletId, activeWallets]);

  const filteredCategories = useMemo(() => {
    if (type === "transfer") return [];
    return allCategories.filter((c) => c.type === type);
  }, [allCategories, type]);

  const effectiveCategoryId = useMemo(() => {
    if (type === "transfer") return "";
    if (categoryId && filteredCategories.some((c) => c.id === categoryId)) {
      return categoryId;
    }
    return filteredCategories[0]?.id ?? "";
  }, [type, categoryId, filteredCategories]);

  const enteredAmount = parsePositiveDigits(amountInput);
  const transferFee = type === "transfer" ? parsePositiveDigits(feeInput) : 0;
  const totalCashAmount =
    type === "transfer" ? enteredAmount + transferFee : enteredAmount;

  const sourceWallet = activeWallets.find((w) => w.id === effectiveWalletId);
  const destWallet = activeWallets.find((w) => w.id === effectiveToWalletId);

  const canSaveTransfer =
    type !== "transfer" ||
    (activeWallets.length >= 2 &&
      Boolean(effectiveToWalletId) &&
      effectiveToWalletId !== effectiveWalletId);

  const confidenceStyle =
    result.confidence === "high"
      ? "bg-[var(--semantic-income)]/12 text-[var(--semantic-income)]"
      : result.confidence === "medium"
        ? "bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
        : "bg-[var(--semantic-warning)]/14 text-[var(--semantic-warning)]";

  const confidenceLabel =
    result.confidence === "high"
      ? "High confidence"
      : result.confidence === "medium"
        ? "Review details"
        : "Low confidence — check fields";

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (enteredAmount <= 0 || !effectiveWalletId) return;
    if (!canSaveTransfer) return;

    const finalMerchant =
      merchant.trim() ||
      (type === "transfer" && sourceWallet && destWallet
        ? `Transfer ${sourceWallet.name} → ${destWallet.name}`
        : "");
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
      rawInput,
      occurredAt: fromJakartaDatetimeLocal(occurredAtLocal),
    });

    onSaved();
  }

  return (
    <form
      onSubmit={handleSave}
      className="flex flex-col gap-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4"
    >
      {/* Header: Confidence + Reset */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
            confidenceStyle,
          )}
        >
          <Sparkles className="h-3 w-3" strokeWidth={1.75} />
          {confidenceLabel}
        </span>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          Reparse
        </button>
      </div>

      {/* Inline Type Toggle */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--surface-subtle)]/80 p-1">
        {(["expense", "income", "transfer"] as const).map((mode) => {
          const active = type === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setType(mode)}
              className={cn(
                "h-8 rounded-[9px] text-[12px] font-semibold capitalize transition-colors",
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

      {/* Inline Merchant & Amount */}
      <div className="grid grid-cols-1 gap-2.5 rounded-2xl bg-[var(--bg-canvas)]/70 p-3">
        <div>
          <label
            htmlFor="ai-preview-merchant"
            className="text-[11px] font-semibold text-[var(--text-secondary)]"
          >
            Merchant / Title
          </label>
          <input
            id="ai-preview-merchant"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="Merchant name"
            required={type !== "transfer"}
            maxLength={120}
            className="mt-0.5 w-full bg-transparent text-[16px] font-bold text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
          />
        </div>

        <div className="border-t border-[var(--border-hairline)] pt-2">
          <label
            htmlFor="ai-preview-amount"
            className="text-[11px] font-semibold text-[var(--text-secondary)]"
          >
            {type === "transfer" ? "Transfer Amount (IDR)" : "Amount (IDR)"}
          </label>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-[15px] font-bold text-[var(--text-secondary)]">
              Rp
            </span>
            <input
              id="ai-preview-amount"
              type="text"
              inputMode="numeric"
              value={amountInput}
              onChange={(e) =>
                setAmountInput(e.target.value.replace(/[^0-9]/g, ""))
              }
              placeholder="0"
              required
              className="w-full bg-transparent text-[22px] leading-[28px] font-extrabold tracking-[-0.02em] tabular-nums text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
            />
          </div>
          {enteredAmount > 0 ? (
            <p className="mt-0.5 text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
              {formatIdr(enteredAmount)}
            </p>
          ) : null}
        </div>
      </div>

      {/* Inline Wallets */}
      <div>
        <span className="mb-1.5 block text-[11px] font-semibold text-[var(--text-secondary)]">
          {type === "transfer"
            ? "From Wallet"
            : type === "income"
              ? "To Wallet"
              : "Wallet"}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {activeWallets.map((w) => {
            const active = w.id === effectiveWalletId;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setWalletId(w.id)}
                className={cn(
                  "h-8 rounded-full border px-3 text-[12px] font-semibold transition-colors",
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                    : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 text-[var(--text-primary)]",
                )}
              >
                {w.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Destination Wallet & Fee for Transfers */}
      {type === "transfer" ? (
        <div className="flex flex-col gap-2.5">
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold text-[var(--text-secondary)]">
              To Wallet
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeWallets
                .filter((w) => w.id !== effectiveWalletId)
                .map((w) => {
                  const active = w.id === effectiveToWalletId;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setToWalletId(w.id)}
                      className={cn(
                        "h-8 rounded-full border px-3 text-[12px] font-semibold transition-colors",
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                          : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 text-[var(--text-primary)]",
                      )}
                    >
                      {w.name}
                    </button>
                  );
                })}
            </div>
          </div>

          <div>
            <label
              htmlFor="ai-preview-fee"
              className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]"
            >
              Admin Fee (IDR)
            </label>
            <Input
              id="ai-preview-fee"
              type="text"
              inputMode="numeric"
              value={feeInput}
              onChange={(e) =>
                setFeeInput(e.target.value.replace(/[^0-9]/g, ""))
              }
              placeholder="0"
              className="h-9 rounded-[12px] bg-[var(--bg-canvas)]/70 px-3 text-[13px] font-semibold tabular-nums"
            />
            {enteredAmount > 0 && sourceWallet && destWallet ? (
              <p className="mt-1 flex flex-wrap items-center gap-1 text-[11px] tabular-nums text-[var(--text-secondary)]">
                <span>
                  {sourceWallet.name}: -{formatIdr(totalCashAmount)}
                </span>
                <ArrowRight className="h-3 w-3" strokeWidth={2} />
                <span>
                  {destWallet.name}: +{formatIdr(enteredAmount)}
                </span>
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Inline Categories */}
      {type !== "transfer" && filteredCategories.length > 0 ? (
        <div>
          <span className="mb-1.5 block text-[11px] font-semibold text-[var(--text-secondary)]">
            Category
          </span>
          <div className="flex flex-wrap gap-1.5">
            {filteredCategories.map((cat) => {
              const active = cat.id === effectiveCategoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={cn(
                    "flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors",
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 text-[var(--text-secondary)]",
                  )}
                >
                  <AppIcon name={cat.icon} className="h-3 w-3" />
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Inline Date/Time & Note */}
      <div className="grid grid-cols-1 gap-2.5">
        <div>
          <label
            htmlFor="ai-preview-datetime"
            className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]"
          >
            Date &amp; Time (WIB)
          </label>
          <Input
            id="ai-preview-datetime"
            type="datetime-local"
            value={occurredAtLocal}
            onChange={(e) => setOccurredAtLocal(e.target.value)}
            required
            className="h-9 rounded-[12px] bg-[var(--bg-canvas)]/70 px-3 text-[13px] tabular-nums"
          />
        </div>

        <div>
          <label
            htmlFor="ai-preview-note"
            className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]"
          >
            Note (Optional)
          </label>
          <Input
            id="ai-preview-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add extra detail..."
            maxLength={500}
            className="h-9 rounded-[12px] bg-[var(--bg-canvas)]/70 px-3 text-[13px]"
          />
        </div>
      </div>

      {/* 1-Tap Save CTA */}
      <Button
        type="submit"
        disabled={
          createTx.isPending ||
          enteredAmount <= 0 ||
          !effectiveWalletId ||
          !canSaveTransfer ||
          (type !== "transfer" && !merchant.trim())
        }
        className="mt-1 h-12 w-full rounded-2xl bg-[var(--accent-primary)] text-[15px] font-semibold text-white hover:opacity-95"
      >
        {createTx.isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={2} />
        ) : (
          <Check className="mr-2 h-4 w-4" strokeWidth={2.2} />
        )}
        Save Transaction
      </Button>
    </form>
  );
}
