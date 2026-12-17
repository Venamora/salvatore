"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowRight, Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type TransactionDto,
  useCategories,
  useDeleteTransaction,
  useUpdateTransaction,
  useWallets,
} from "@/hooks/use-finance";
import {
  formatIdr,
  fromJakartaDatetimeLocal,
  toJakartaDatetimeLocal,
} from "@/lib/format";
import { AppIcon } from "@/lib/icons";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { MANUAL_TRANSACTION_TYPES } from "@/lib/validation/finance";

type EditableTxType = (typeof MANUAL_TRANSACTION_TYPES)[number];

interface EditTransactionSheetProps {
  transaction: TransactionDto | null;
  onClose: () => void;
}

function parsePositiveDigits(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return 0;
  const num = Number.parseInt(digits, 10);
  return Number.isFinite(num) ? num : 0;
}

function EditTransactionSheetForm({
  transaction,
  onClose,
}: {
  transaction: TransactionDto;
  onClose: () => void;
}) {
  const walletsQuery = useWallets(true);
  const categoriesQuery = useCategories();
  const updateTx = useUpdateTransaction();
  const deleteTx = useDeleteTransaction();

  const allWallets = useMemo(
    () => walletsQuery.data?.wallets ?? [],
    [walletsQuery.data?.wallets],
  );
  const activeWallets = useMemo(
    () => allWallets.filter((w) => !w.isArchived),
    [allWallets],
  );
  const allCategories = useMemo(
    () => categoriesQuery.data?.categories ?? [],
    [categoriesQuery.data?.categories],
  );

  const initialType: EditableTxType =
    transaction.type === "receivable_settlement"
      ? "income"
      : transaction.type;
  const initialAmount =
    transaction.type === "transfer"
      ? String(Math.max(0, transaction.cashAmount - transaction.transferFee))
      : String(transaction.cashAmount);

  const [type, setType] = useState<EditableTxType>(initialType);
  const [amountInput, setAmountInput] = useState(initialAmount);
  const [feeInput, setFeeInput] = useState(
    transaction.type === "transfer" && transaction.transferFee > 0
      ? String(transaction.transferFee)
      : "",
  );
  const [walletId, setWalletId] = useState(transaction.walletId);
  const [toWalletId, setToWalletId] = useState(transaction.toWalletId ?? "");
  const [categoryId, setCategoryId] = useState(transaction.categoryId ?? "");
  const [merchant, setMerchant] = useState(transaction.merchant);
  const [note, setNote] = useState(transaction.note ?? "");
  const [occurredAtLocal, setOccurredAtLocal] = useState(() =>
    toJakartaDatetimeLocal(transaction.occurredAt),
  );
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const isLockedSystemTx =
    transaction.type === "receivable_settlement" || transaction.isSplitBill;

  const selectableWallets = useMemo(() => {
    const ids = new Set(activeWallets.map((w) => w.id));
    const extras = allWallets.filter(
      (w) =>
        !ids.has(w.id) &&
        (w.id === transaction.walletId || w.id === transaction.toWalletId),
    );
    return [...activeWallets, ...extras];
  }, [activeWallets, allWallets, transaction]);

  const effectiveToWalletId = useMemo(() => {
    if (toWalletId && toWalletId !== walletId) return toWalletId;
    return selectableWallets.find((w) => w.id !== walletId)?.id ?? "";
  }, [toWalletId, walletId, selectableWallets]);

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

  const sourceWallet = selectableWallets.find((w) => w.id === walletId);
  const destWallet = selectableWallets.find((w) => w.id === effectiveToWalletId);
  const isBusy = updateTx.isPending || deleteTx.isPending;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (isLockedSystemTx) return;
    if (enteredAmount <= 0 || !walletId) return;
    if (
      type === "transfer" &&
      (!effectiveToWalletId || effectiveToWalletId === walletId)
    ) {
      return;
    }

    const finalMerchant =
      merchant.trim() ||
      (type === "transfer" && sourceWallet && destWallet
        ? `Transfer ${sourceWallet.name} → ${destWallet.name}`
        : "");
    if (!finalMerchant) return;

    await updateTx.mutateAsync({
      id: transaction.id,
      data: {
        type,
        walletId,
        toWalletId: type === "transfer" ? effectiveToWalletId : null,
        categoryId: type === "transfer" ? null : effectiveCategoryId || null,
        cashAmount: totalCashAmount,
        transferFee,
        merchant: finalMerchant,
        note: note.trim() || null,
        occurredAt: fromJakartaDatetimeLocal(occurredAtLocal),
      },
    });
    onClose();
  }

  async function handleDelete() {
    await deleteTx.mutateAsync(transaction.id);
    onClose();
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
          Edit Transaction
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close transaction sheet"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>

      {isLockedSystemTx ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[var(--semantic-warning)]/30 bg-[var(--semantic-warning)]/10 p-3.5 text-[13px] text-[var(--text-primary)]">
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--semantic-warning)]"
            strokeWidth={1.75}
          />
          <span>
            {transaction.type === "receivable_settlement"
              ? "Receivable settlements are managed from the Receivables tab."
              : "Split bill transactions cannot be edited directly here."}
          </span>
        </div>
      ) : (
        <form onSubmit={handleSave} className="mt-4 flex flex-col gap-3.5">
          {/* Switchable Type: Expense | Income | Transfer */}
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

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3">
            <label
              htmlFor="edit-amount"
              className="block text-[12px] font-semibold text-[var(--text-secondary)]"
            >
              {type === "transfer" ? "Transfer Amount (IDR)" : "Amount (IDR)"}
            </label>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-[18px] font-bold text-[var(--text-secondary)]">
                Rp
              </span>
              <input
                id="edit-amount"
                type="text"
                inputMode="numeric"
                value={amountInput}
                onChange={(e) =>
                  setAmountInput(e.target.value.replace(/[^0-9]/g, ""))
                }
                required
                className="w-full bg-transparent text-[26px] leading-[32px] font-extrabold tracking-[-0.02em] tabular-nums text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
              {type === "transfer"
                ? "From Wallet"
                : type === "income"
                  ? "To Wallet"
                  : "Wallet"}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {selectableWallets.map((w) => {
                const active = w.id === walletId;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWalletId(w.id)}
                    className={cn(
                      "h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
                      active
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                        : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)]",
                    )}
                  >
                    {w.name}
                  </button>
                );
              })}
            </div>
          </div>

          {type === "transfer" ? (
            <div className="flex flex-col gap-3">
              <div>
                <span className="mb-1.5 block text-[12px] font-semibold text-[var(--text-secondary)]">
                  To Wallet
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectableWallets
                    .filter((w) => w.id !== walletId)
                    .map((w) => {
                      const active = w.id === effectiveToWalletId;
                      return (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setToWalletId(w.id)}
                          className={cn(
                            "h-9 rounded-full border px-3.5 text-[13px] font-semibold transition-colors",
                            active
                              ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                              : "border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)]",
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
                  htmlFor="edit-fee"
                  className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]"
                >
                  Admin Fee (Optional, IDR)
                </label>
                <Input
                  id="edit-fee"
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
                      onClick={() => setCategoryId(cat.id)}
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

          <div>
            <label
              htmlFor="edit-merchant"
              className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]"
            >
              Merchant / Title
            </label>
            <Input
              id="edit-merchant"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              required={type !== "transfer"}
              maxLength={120}
              className="h-11 rounded-[14px] bg-[var(--surface-card)] px-3.5 text-[15px]"
            />
          </div>

          <div>
            <label
              htmlFor="edit-datetime"
              className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]"
            >
              Date &amp; Time (WIB)
            </label>
            <Input
              id="edit-datetime"
              type="datetime-local"
              value={occurredAtLocal}
              onChange={(e) => setOccurredAtLocal(e.target.value)}
              required
              className="h-11 rounded-[14px] bg-[var(--surface-card)] px-3.5 text-[14px] tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="edit-note"
              className="mb-1 block text-[12px] font-semibold text-[var(--text-secondary)]"
            >
              Note (Optional)
            </label>
            <Input
              id="edit-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              className="h-11 rounded-[14px] bg-[var(--surface-card)] px-3.5 text-[14px]"
            />
          </div>

          <Button
            type="submit"
            disabled={isBusy || enteredAmount <= 0}
            className="mt-1 h-12 w-full rounded-2xl bg-[var(--accent-primary)] text-[15px] font-semibold text-white hover:opacity-95"
          >
            {updateTx.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={2} />
            ) : null}
            Save Changes
          </Button>
        </form>
      )}

      {transaction.type !== "receivable_settlement" ? (
        <div className="mt-3 border-t border-[var(--border-hairline)] pt-3">
          {confirmingDelete ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => setConfirmingDelete(false)}
                className="h-11 flex-1 rounded-2xl border-[var(--border-hairline)] bg-[var(--surface-card)] text-[13px] font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isBusy}
                onClick={handleDelete}
                className="h-11 flex-1 rounded-2xl bg-[var(--semantic-expense)] text-[13px] font-semibold text-white hover:opacity-95"
              >
                {deleteTx.isPending ? (
                  <Loader2
                    className="mr-1.5 h-4 w-4 animate-spin"
                    strokeWidth={2}
                  />
                ) : null}
                Confirm Delete
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={() => setConfirmingDelete(true)}
              className="h-11 w-full rounded-2xl border-[var(--semantic-expense)]/30 bg-[var(--semantic-expense)]/8 text-[13px] font-semibold text-[var(--semantic-expense)] hover:bg-[var(--semantic-expense)]/15"
            >
              <Trash2 className="mr-1.5 h-4 w-4" strokeWidth={1.75} />
              Delete Transaction
            </Button>
          )}
        </div>
      ) : null}
    </>
  );
}

export function EditTransactionSheet({
  transaction,
  onClose,
}: EditTransactionSheetProps) {
  const open = Boolean(transaction);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {transaction ? (
        <>
          <motion.div
            key="edit-tx-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 z-[70] bg-black/35 backdrop-blur-[2px]"
          />

          <motion.section
            key="edit-tx-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Edit Transaction"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={springs.sheet}
            className="glass-sheet fixed inset-x-0 bottom-0 z-[80] mx-auto max-h-[90dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[28px] px-5 pt-3 pb-[calc(28px+env(safe-area-inset-bottom))]"
          >
            <div className="mb-3 flex justify-center">
              <span
                aria-hidden="true"
                className="h-1.5 w-10 rounded-full bg-[var(--text-tertiary)]/40"
              />
            </div>

            <EditTransactionSheetForm
              key={transaction.id}
              transaction={transaction}
              onClose={onClose}
            />
          </motion.section>
        </>
      ) : null}
    </AnimatePresence>
  );
}
