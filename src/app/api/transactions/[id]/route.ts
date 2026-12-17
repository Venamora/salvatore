import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import {
  apiError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api/response";
import { requireSession } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import {
  categories,
  receivablePayments,
  receivables,
  splitBills,
  transactions,
  wallets,
} from "@/lib/db/schema";
import {
  applyWalletDeltas,
  computeEditDeltas,
  computePersonalAmount,
  computeReversalDeltas,
} from "@/lib/domain/wallet-accounting";
import { updateTransactionSchema } from "@/lib/validation/finance";

const uuidSchema = z.string().uuid();

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return apiError("VALIDATION_ERROR", "Invalid transaction ID.", 400);
  }

  const body = await request.json().catch(() => null);
  const parsed = updateTransactionSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error);
  }

  const input = parsed.data;
  const toWalletId = input.type === "transfer" ? (input.toWalletId ?? null) : null;
  const transferFee = input.type === "transfer" ? input.transferFee : 0;
  const categoryId = input.type === "transfer" ? null : (input.categoryId ?? null);

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(transactions)
        .where(
          and(eq(transactions.id, id), eq(transactions.userId, auth.user.id)),
        )
        .limit(1);

      if (!existing) {
        return { kind: "not_found" as const };
      }

      if (existing.type === "receivable_settlement") {
        return {
          kind: "conflict" as const,
          message:
            "Receivable settlement transactions must be managed from Receivables.",
        };
      }

      const [linkedSplit] = await tx
        .select({ id: splitBills.id })
        .from(splitBills)
        .where(eq(splitBills.transactionId, existing.id))
        .limit(1);

      if (linkedSplit) {
        return {
          kind: "conflict" as const,
          message:
            "Split bill transactions cannot be edited directly as standard transactions.",
        };
      }

      // Validate target wallet(s) & category ownership
      const [sourceWallet] = await tx
        .select({ id: wallets.id })
        .from(wallets)
        .where(
          and(eq(wallets.id, input.walletId), eq(wallets.userId, auth.user.id)),
        )
        .limit(1);

      if (!sourceWallet) {
        return {
          kind: "invalid" as const,
          message: "Selected source wallet was not found.",
        };
      }

      if (toWalletId) {
        const [destWallet] = await tx
          .select({ id: wallets.id })
          .from(wallets)
          .where(
            and(eq(wallets.id, toWalletId), eq(wallets.userId, auth.user.id)),
          )
          .limit(1);

        if (!destWallet) {
          return {
            kind: "invalid" as const,
            message: "Selected destination wallet was not found.",
          };
        }
      }

      if (categoryId) {
        const [cat] = await tx
          .select({ id: categories.id })
          .from(categories)
          .where(
            and(
              eq(categories.id, categoryId),
              eq(categories.userId, auth.user.id),
            ),
          )
          .limit(1);

        if (!cat) {
          return {
            kind: "invalid" as const,
            message: "Selected category was not found.",
          };
        }
      }

      const editDeltas = computeEditDeltas(
        {
          type: existing.type,
          walletId: existing.walletId,
          toWalletId: existing.toWalletId,
          cashAmount: existing.cashAmount,
          transferFee: existing.transferFee,
        },
        {
          type: input.type,
          walletId: input.walletId,
          toWalletId,
          cashAmount: input.cashAmount,
          transferFee,
        },
      );

      const personalAmount = computePersonalAmount({
        type: input.type,
        cashAmount: input.cashAmount,
        transferFee,
      });

      const [updated] = await tx
        .update(transactions)
        .set({
          type: input.type,
          walletId: input.walletId,
          toWalletId,
          categoryId,
          cashAmount: input.cashAmount,
          transferFee,
          personalAmount,
          merchant: input.merchant,
          note: input.note?.trim() ? input.note.trim() : null,
          occurredAt: new Date(input.occurredAt),
          updatedAt: new Date(),
        })
        .where(
          and(eq(transactions.id, id), eq(transactions.userId, auth.user.id)),
        )
        .returning();

      await applyWalletDeltas(tx, auth.user.id, editDeltas);

      return { kind: "ok" as const, transaction: updated };
    });

    if (result.kind === "not_found") {
      return apiError("NOT_FOUND", "Transaction not found.", 404);
    }
    if (result.kind === "conflict") {
      return apiError("CONFLICT", result.message, 409);
    }
    if (result.kind === "invalid") {
      return apiError("VALIDATION_ERROR", result.message, 400);
    }

    return apiSuccess({ transaction: result.transaction });
  } catch (error) {
    console.error("PATCH /api/transactions/[id] failed:", error);
    return apiError("INTERNAL_ERROR", "Failed to update transaction.", 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return apiError("VALIDATION_ERROR", "Invalid transaction ID.", 400);
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(transactions)
        .where(
          and(eq(transactions.id, id), eq(transactions.userId, auth.user.id)),
        )
        .limit(1);

      if (!existing) {
        return { kind: "not_found" as const };
      }

      if (existing.type === "receivable_settlement") {
        return {
          kind: "conflict" as const,
          message:
            "Receivable settlement transactions cannot be deleted directly.",
        };
      }

      // Block deleting a split-bill transaction if any receivable payments exist (AGENTS.md invariant)
      const [linkedSplit] = await tx
        .select({ id: splitBills.id })
        .from(splitBills)
        .where(eq(splitBills.transactionId, existing.id))
        .limit(1);

      if (linkedSplit) {
        const [paymentsCount] = await tx
          .select({ total: count() })
          .from(receivablePayments)
          .innerJoin(
            receivables,
            eq(receivablePayments.receivableId, receivables.id),
          )
          .where(eq(receivables.splitBillId, linkedSplit.id));

        if ((paymentsCount?.total ?? 0) > 0) {
          return {
            kind: "conflict" as const,
            message:
              "Cannot delete a split bill that already has recorded receivable payments.",
          };
        }
      }

      const reversalDeltas = computeReversalDeltas({
        type: existing.type,
        walletId: existing.walletId,
        toWalletId: existing.toWalletId,
        cashAmount: existing.cashAmount,
        transferFee: existing.transferFee,
      });

      await applyWalletDeltas(tx, auth.user.id, reversalDeltas);

      await tx
        .delete(transactions)
        .where(
          and(eq(transactions.id, id), eq(transactions.userId, auth.user.id)),
        );

      return { kind: "ok" as const };
    });

    if (result.kind === "not_found") {
      return apiError("NOT_FOUND", "Transaction not found.", 404);
    }
    if (result.kind === "conflict") {
      return apiError("CONFLICT", result.message, 409);
    }

    return apiSuccess({ deletedId: id });
  } catch (error) {
    console.error("DELETE /api/transactions/[id] failed:", error);
    return apiError("INTERNAL_ERROR", "Failed to delete transaction.", 500);
  }
}
