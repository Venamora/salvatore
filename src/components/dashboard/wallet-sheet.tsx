"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, Check, Loader2, Star, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useCreateWallet,
  useDeleteWallet,
  useUpdateWallet,
  type WalletDto,
} from "@/hooks/use-finance";
import { formatIdr } from "@/lib/format";
import {
  AppIcon,
  getDefaultWalletIcon,
  getWalletPresetClass,
  getWalletTypeLabel,
  WALLET_PRESET_META,
} from "@/lib/icons";
import { springs } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type {
  WALLET_COLOR_PRESETS,
  WALLET_TYPES,
} from "@/lib/validation/finance";

type WalletType = (typeof WALLET_TYPES)[number];
type WalletColorPreset = (typeof WALLET_COLOR_PRESETS)[number];

interface WalletSheetProps {
  open: boolean;
  onClose: () => void;
  wallet?: WalletDto | null;
  defaultWalletId?: string | null;
}

const WALLET_TYPE_OPTIONS: Array<{ id: WalletType; label: string }> = [
  { id: "bank", label: "Bank" },
  { id: "ewallet", label: "E-Wallet" },
  { id: "cash", label: "Cash" },
  { id: "credit", label: "Credit" },
];

function parseSignedInteger(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "-") return 0;
  const negative = trimmed.startsWith("-");
  const digits = trimmed.replace(/[^0-9]/g, "");
  if (!digits) return 0;
  const num = Number.parseInt(digits, 10);
  if (!Number.isFinite(num)) return 0;
  return negative ? -num : num;
}

function WalletSheetForm({
  wallet,
  defaultWalletId,
  onClose,
}: {
  wallet?: WalletDto | null;
  defaultWalletId?: string | null;
  onClose: () => void;
}) {
  const isEditing = Boolean(wallet);
  const createWallet = useCreateWallet();
  const updateWallet = useUpdateWallet();
  const deleteWallet = useDeleteWallet();

  const [name, setName] = useState(wallet?.name ?? "");
  const [type, setType] = useState<WalletType>(wallet?.type ?? "bank");
  const [balanceInput, setBalanceInput] = useState(
    wallet ? String(wallet.balance) : "0",
  );
  const [colorPreset, setColorPreset] = useState<WalletColorPreset>(
    (wallet?.colorPreset as WalletColorPreset) || "ocean-blue",
  );
  const [isDefault, setIsDefault] = useState(
    wallet ? wallet.id === defaultWalletId : !defaultWalletId,
  );

  const isBusy =
    createWallet.isPending || updateWallet.isPending || deleteWallet.isPending;

  const previewBalance = wallet
    ? wallet.balance
    : parseSignedInteger(balanceInput);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const icon = getDefaultWalletIcon(type);

    if (wallet) {
      await updateWallet.mutateAsync({
        id: wallet.id,
        data: {
          name: cleanName,
          type,
          colorPreset,
          icon,
          isDefault,
        },
      });
      onClose();
    } else {
      await createWallet.mutateAsync({
        name: cleanName,
        type,
        initialBalance: parseSignedInteger(balanceInput),
        colorPreset,
        icon,
        isDefault,
      });
      onClose();
    }
  }

  async function handleArchive() {
    if (!wallet) return;
    await updateWallet.mutateAsync({
      id: wallet.id,
      data: { isArchived: true },
    });
    onClose();
  }

  async function handleDelete() {
    if (!wallet) return;
    await deleteWallet.mutateAsync(wallet.id);
    onClose();
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
          {isEditing ? "Edit Wallet" : "New Wallet"}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close wallet sheet"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
        >
          <X className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>

      {/* Live Apple Wallet Card Preview */}
      <div className="mt-4 flex justify-center">
        <div
          className={`${getWalletPresetClass(colorPreset)} flex h-[120px] w-full max-w-[260px] flex-col justify-between rounded-3xl p-4 shadow-md`}
        >
          <div className="flex items-center justify-between">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/18">
              <AppIcon
                name={getDefaultWalletIcon(type)}
                className="h-4 w-4 text-white"
              />
            </span>
            <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {getWalletTypeLabel(type)}
            </span>
          </div>
          <div>
            <p className="truncate text-[13px] font-medium text-white/85">
              {name.trim() || "Wallet Name"}
            </p>
            <p className="mt-0.5 text-[19px] font-bold tracking-[-0.02em] tabular-nums text-white">
              {formatIdr(previewBalance)}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
        <div>
          <label
            htmlFor="wallet-name"
            className="mb-1.5 block text-[13px] font-semibold text-[var(--text-secondary)]"
          >
            Wallet Name
          </label>
          <Input
            id="wallet-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. BCA, GoPay, Cash"
            maxLength={48}
            required
            className="h-12 rounded-[14px] bg-[var(--surface-card)] px-3.5 text-[15px]"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] font-semibold text-[var(--text-secondary)]">
            Type
          </span>
          <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-[var(--surface-subtle)]/80 p-1">
            {WALLET_TYPE_OPTIONS.map((opt) => {
              const active = type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setType(opt.id)}
                  className={cn(
                    "h-10 rounded-[12px] text-[13px] font-semibold transition-colors",
                    active
                      ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {!isEditing ? (
          <div>
            <label
              htmlFor="wallet-balance"
              className="mb-1.5 block text-[13px] font-semibold text-[var(--text-secondary)]"
            >
              Starting Balance (IDR)
            </label>
            <Input
              id="wallet-balance"
              type="text"
              inputMode={type === "credit" ? "text" : "numeric"}
              value={balanceInput}
              onChange={(e) => {
                const raw = e.target.value;
                if (type === "credit") {
                  setBalanceInput(raw.replace(/[^0-9-]/g, ""));
                } else {
                  setBalanceInput(raw.replace(/[^0-9]/g, ""));
                }
              }}
              placeholder="0"
              className="h-12 rounded-[14px] bg-[var(--surface-card)] px-3.5 text-[16px] font-bold tabular-nums"
            />
            {type === "credit" ? (
              <p className="mt-1.5 text-[12px] text-[var(--text-secondary)]">
                Enter <span className="font-semibold">0</span> or your current
                unpaid bill as a negative number (not your credit limit).
              </p>
            ) : null}
          </div>
        ) : null}

        <div>
          <span className="mb-2 block text-[13px] font-semibold text-[var(--text-secondary)]">
            Card Style
          </span>
          <div className="grid grid-cols-6 gap-2">
            {WALLET_PRESET_META.map((preset) => {
              const selected = colorPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setColorPreset(preset.id)}
                  aria-label={preset.label}
                  className={`${preset.className} flex h-11 w-full items-center justify-center rounded-2xl transition-transform active:scale-95 ${
                    selected
                      ? "ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--surface-card)]"
                      : ""
                  }`}
                >
                  {selected ? (
                    <Check className="h-4 w-4 text-white" strokeWidth={2.5} />
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isDefault}
          onClick={() => setIsDefault((prev) => !prev)}
          className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 py-3 text-left"
        >
          <div className="flex items-center gap-2.5">
            <Star
              className={cn(
                "h-4 w-4",
                isDefault
                  ? "fill-[var(--accent-primary)] text-[var(--accent-primary)]"
                  : "text-[var(--text-tertiary)]",
              )}
              strokeWidth={1.75}
            />
            <div>
              <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                Default wallet
              </p>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Pre-selected in Quick Add &amp; AI entry
              </p>
            </div>
          </div>
          <span
            className={cn(
              "flex h-6 w-11 items-center rounded-full p-0.5 transition-colors",
              isDefault
                ? "bg-[var(--accent-primary)]"
                : "bg-[var(--surface-subtle)]",
            )}
          >
            <span
              className={cn(
                "h-5 w-5 rounded-full bg-white shadow-xs transition-transform",
                isDefault ? "translate-x-5" : "translate-x-0",
              )}
            />
          </span>
        </button>

        <Button
          type="submit"
          disabled={isBusy || !name.trim()}
          className="h-12 w-full rounded-2xl bg-[var(--accent-primary)] text-[15px] font-semibold text-white hover:opacity-95"
        >
          {isBusy ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={2} />
          ) : null}
          {isEditing ? "Save Changes" : "Create Wallet"}
        </Button>

        {isEditing ? (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={handleArchive}
              className="h-11 rounded-2xl border-[var(--border-hairline)] bg-[var(--surface-card)] text-[13px] font-semibold text-[var(--text-secondary)]"
            >
              <Archive className="mr-1.5 h-4 w-4" strokeWidth={1.75} />
              Archive
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={handleDelete}
              className="h-11 rounded-2xl border-[var(--semantic-expense)]/30 bg-[var(--semantic-expense)]/8 text-[13px] font-semibold text-[var(--semantic-expense)] hover:bg-[var(--semantic-expense)]/15"
            >
              <Trash2 className="mr-1.5 h-4 w-4" strokeWidth={1.75} />
              Delete
            </Button>
          </div>
        ) : null}
      </form>
    </>
  );
}

export function WalletSheet({
  open,
  onClose,
  wallet,
  defaultWalletId,
}: WalletSheetProps) {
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
      {open ? (
        <>
          <motion.div
            key="wallet-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 z-[70] bg-black/35 backdrop-blur-[2px]"
          />

          <motion.section
            key="wallet-sheet-panel"
            role="dialog"
            aria-modal="true"
            aria-label={wallet ? "Edit Wallet" : "Add Wallet"}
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

            <WalletSheetForm
              key={wallet?.id ?? "new-wallet"}
              wallet={wallet}
              defaultWalletId={defaultWalletId}
              onClose={onClose}
            />
          </motion.section>
        </>
      ) : null}
    </AnimatePresence>
  );
}
