import { formatIdr } from "@/lib/format";
import {
  type AiConfidence,
  type ParsedTransactionDraft,
  type ParseTextResult,
  type RawAiParsedTransaction,
} from "./schemas";

export interface SanitizeDraftContext {
  nowIsoWib: string;
  wallets: Array<{ id: string; name: string; type: string }>;
  defaultWalletId: string | null;
  categories: Array<{ id: string; name: string; type: "expense" | "income" }>;
}

function isValidIsoTimestamp(value: string | null | undefined): value is string {
  if (!value) return false;
  const parsed = Date.parse(value);
  return !Number.isNaN(parsed);
}

function downgradeConfidence(
  current: AiConfidence,
  target: AiConfidence,
): AiConfidence {
  const rank: Record<AiConfidence, number> = { low: 0, medium: 1, high: 2 };
  return rank[target] < rank[current] ? target : current;
}

/**
 * Post-LLM deterministic sanitizer: verifies wallet/category IDs against the
 * user's real database rows, enforces transfer invariants, and normalizes
 * amounts/timestamps so hallucinated IDs can never leak into DB mutations.
 */
export function sanitizeParsedDraft(
  raw: RawAiParsedTransaction,
  ctx: SanitizeDraftContext,
): ParseTextResult {
  const walletIds = new Set(ctx.wallets.map((w) => w.id));
  const walletById = new Map(ctx.wallets.map((w) => [w.id, w]));
  const categoryById = new Map(ctx.categories.map((c) => [c.id, c]));

  let confidence: AiConfidence = raw.confidence ?? "medium";
  const amount = Math.max(0, Math.round(raw.amount));
  const transferFee =
    raw.type === "transfer" ? Math.max(0, Math.round(raw.transferFee ?? 0)) : 0;

  if (amount <= 0) {
    confidence = downgradeConfidence(confidence, "low");
  }

  // Validate source walletId or fall back cleanly to defaultWalletId / first active wallet
  let walletId: string | null =
    raw.walletId && walletIds.has(raw.walletId) ? raw.walletId : null;

  if (!walletId) {
    if (ctx.defaultWalletId && walletIds.has(ctx.defaultWalletId)) {
      walletId = ctx.defaultWalletId;
    } else if (ctx.wallets.length > 0) {
      walletId = ctx.wallets[0].id;
    }
    if (raw.walletId) {
      // LLM provided an unrecognized wallet ID
      confidence = downgradeConfidence(confidence, "medium");
    }
  }

  let toWalletId: string | null = null;
  let categoryId: string | null = null;

  if (raw.type === "transfer") {
    if (
      raw.toWalletId &&
      walletIds.has(raw.toWalletId) &&
      raw.toWalletId !== walletId
    ) {
      toWalletId = raw.toWalletId;
    } else {
      toWalletId = null;
      confidence = downgradeConfidence(confidence, "low");
    }
    categoryId = null;
  } else {
    const matchedCategory = raw.categoryId
      ? categoryById.get(raw.categoryId)
      : undefined;

    if (matchedCategory && matchedCategory.type === raw.type) {
      categoryId = matchedCategory.id;
    } else {
      const otherFallback = ctx.categories.find(
        (c) => c.type === raw.type && c.name.toLowerCase() === "other",
      );
      categoryId = otherFallback?.id ?? null;
    }
  }

  let merchant = (raw.merchant ?? "").trim().slice(0, 120);
  if (!merchant) {
    if (raw.type === "transfer" && walletId && toWalletId) {
      const fromName = walletById.get(walletId)?.name ?? "Wallet";
      const toName = walletById.get(toWalletId)?.name ?? "Wallet";
      merchant = `Transfer ${fromName} → ${toName}`;
    } else {
      confidence = downgradeConfidence(confidence, "low");
    }
  }

  const occurredAt = isValidIsoTimestamp(raw.occurredAt)
    ? new Date(raw.occurredAt).toISOString()
    : new Date(ctx.nowIsoWib).toISOString();

  const note = raw.note?.trim() ? raw.note.trim().slice(0, 500) : null;

  return {
    draft: {
      type: raw.type,
      amount,
      transferFee,
      merchant,
      categoryId,
      walletId,
      toWalletId,
      occurredAt,
      note,
    },
    confidence,
  };
}

/**
 * Checks whether an AI-parsed draft is safe for automatic persistence
 * in /api/shortcuts/quick-add (blocks low-confidence or incomplete drafts).
 */
export function isDraftAutoSavable(result: ParseTextResult): boolean {
  if (result.confidence === "low") return false;

  const { draft } = result;
  if (draft.amount <= 0) return false;
  if (!draft.walletId) return false;
  if (!draft.merchant.trim()) return false;

  if (draft.type === "transfer") {
    if (!draft.toWalletId || draft.toWalletId === draft.walletId) {
      return false;
    }
    if (draft.transferFee < 0) return false;
  }

  return true;
}

/**
 * Formats a concise 1-line notification string returned to iOS Shortcuts.
 */
export function formatShortcutSummary(input: {
  draft: ParsedTransactionDraft;
  walletName: string;
  toWalletName?: string | null;
}): string {
  const { draft, walletName, toWalletName } = input;

  if (draft.type === "transfer") {
    const dest = toWalletName ?? "Wallet";
    const feeText =
      draft.transferFee > 0 ? ` + fee ${formatIdr(draft.transferFee)}` : "";
    return `Saved transfer: ${walletName} → ${dest} ${formatIdr(draft.amount)}${feeText}`;
  }

  const sign = draft.type === "income" ? "+" : "-";
  return `Saved: ${draft.merchant} ${sign}${formatIdr(draft.amount)} (${walletName})`;
}
