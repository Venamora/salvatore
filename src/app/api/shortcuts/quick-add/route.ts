import { and, asc, eq } from "drizzle-orm";
import { getAIService } from "@/lib/ai/ai-service";
import { mapAiErrorToResponse } from "@/lib/ai/errors";
import { formatShortcutSummary, isDraftAutoSavable } from "@/lib/ai/sanitize";
import { shortcutsQuickAddSchema } from "@/lib/ai/schemas";
import {
  apiError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api/response";
import { requireApiToken } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { categories, transactions, users, wallets } from "@/lib/db/schema";
import {
  applyWalletDeltas,
  computePersonalAmount,
  computeTransactionDeltas,
} from "@/lib/domain/wallet-accounting";
import { getJakartaNowIso } from "@/lib/format";

export async function POST(request: Request) {
  const auth = await requireApiToken(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = shortcutsQuickAddSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error);
  }

  const { text, autoSave } = parsed.data;

  const [[userRow], activeWallets, userCategories] = await Promise.all([
    db
      .select({ defaultWalletId: users.defaultWalletId })
      .from(users)
      .where(eq(users.id, auth.user.id))
      .limit(1),
    db
      .select({
        id: wallets.id,
        name: wallets.name,
        type: wallets.type,
      })
      .from(wallets)
      .where(
        and(eq(wallets.userId, auth.user.id), eq(wallets.isArchived, false)),
      )
      .orderBy(asc(wallets.createdAt)),
    db
      .select({
        id: categories.id,
        name: categories.name,
        type: categories.type,
      })
      .from(categories)
      .where(eq(categories.userId, auth.user.id))
      .orderBy(asc(categories.name)),
  ]);

  if (activeWallets.length === 0) {
    return apiSuccess({
      saved: false,
      summaryText:
        "No active wallet found — open Salvatore to create a wallet first.",
    });
  }

  let aiResult;
  try {
    aiResult = await getAIService().parseTransactionText({
      text,
      nowIsoWib: getJakartaNowIso(),
      wallets: activeWallets,
      defaultWalletId: userRow?.defaultWalletId ?? null,
      categories: userCategories,
    });
  } catch (error) {
    return mapAiErrorToResponse(error);
  }

  if (!autoSave || !isDraftAutoSavable(aiResult)) {
    return apiSuccess({
      saved: false,
      summaryText:
        aiResult.confidence === "low" || !isDraftAutoSavable(aiResult)
          ? "Couldn't parse clearly — open Salvatore to record manually."
          : "Parsed draft ready (autoSave disabled).",
      confidence: aiResult.confidence,
      draft: aiResult.draft,
    });
  }

  const { draft } = aiResult;
  const walletId = draft.walletId!;
  const toWalletId = draft.type === "transfer" ? draft.toWalletId : null;
  const transferFee = draft.type === "transfer" ? draft.transferFee : 0;
  const cashAmount =
    draft.type === "transfer" ? draft.amount + transferFee : draft.amount;

  const walletById = new Map(activeWallets.map((w) => [w.id, w]));

  try {
    const created = await db.transaction(async (tx) => {
      const personalAmount = computePersonalAmount({
        type: draft.type,
        cashAmount,
        transferFee,
      });

      const deltas = computeTransactionDeltas({
        type: draft.type,
        walletId,
        toWalletId,
        cashAmount,
        transferFee,
      });

      const [row] = await tx
        .insert(transactions)
        .values({
          userId: auth.user.id,
          walletId,
          toWalletId,
          categoryId: draft.type === "transfer" ? null : draft.categoryId,
          type: draft.type,
          cashAmount,
          transferFee,
          personalAmount,
          merchant: draft.merchant,
          note: draft.note,
          rawInput: text,
          occurredAt: new Date(draft.occurredAt),
        })
        .returning();

      await applyWalletDeltas(tx, auth.user.id, deltas);
      return row;
    });

    const summaryText = formatShortcutSummary({
      draft,
      walletName: walletById.get(walletId)?.name ?? "Wallet",
      toWalletName: toWalletId ? (walletById.get(toWalletId)?.name ?? null) : null,
    });

    return apiSuccess(
      {
        saved: true,
        summaryText,
        confidence: aiResult.confidence,
        transaction: created,
      },
      201,
    );
  } catch (error) {
    console.error("POST /api/shortcuts/quick-add failed:", error);
    return apiError(
      "INTERNAL_ERROR",
      "Failed to save transaction from shortcut.",
      500,
    );
  }
}
