import { and, asc, count, eq, ne, or } from "drizzle-orm";
import { z } from "zod";
import {
  apiError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api/response";
import { requireSession } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import {
  receivablePayments,
  recurringRules,
  transactions,
  users,
  wallets,
} from "@/lib/db/schema";
import { updateWalletSchema } from "@/lib/validation/finance";

const uuidSchema = z.string().uuid();

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return apiError("VALIDATION_ERROR", "Invalid wallet ID.", 400);
  }

  const body = await request.json().catch(() => null);
  const parsed = updateWalletSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error);
  }

  const input = parsed.data;

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(wallets)
        .where(and(eq(wallets.id, id), eq(wallets.userId, auth.user.id)))
        .limit(1);

      if (!existing) {
        return null;
      }

      const [updated] = await tx
        .update(wallets)
        .set({
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.type !== undefined ? { type: input.type } : {}),
          ...(input.colorPreset !== undefined
            ? { colorPreset: input.colorPreset }
            : {}),
          ...(input.icon !== undefined ? { icon: input.icon } : {}),
          ...(input.isArchived !== undefined
            ? { isArchived: input.isArchived }
            : {}),
          updatedAt: new Date(),
        })
        .where(and(eq(wallets.id, id), eq(wallets.userId, auth.user.id)))
        .returning();

      const [userRow] = await tx
        .select({ defaultWalletId: users.defaultWalletId })
        .from(users)
        .where(eq(users.id, auth.user.id))
        .limit(1);

      let defaultWalletId = userRow?.defaultWalletId ?? null;

      if (input.isDefault === true && !updated.isArchived) {
        await tx
          .update(users)
          .set({ defaultWalletId: updated.id, updatedAt: new Date() })
          .where(eq(users.id, auth.user.id));
        defaultWalletId = updated.id;
      } else if (
        defaultWalletId === updated.id &&
        (updated.isArchived || input.isDefault === false)
      ) {
        const [fallback] = await tx
          .select({ id: wallets.id })
          .from(wallets)
          .where(
            and(
              eq(wallets.userId, auth.user.id),
              eq(wallets.isArchived, false),
              ne(wallets.id, updated.id),
            ),
          )
          .orderBy(asc(wallets.createdAt))
          .limit(1);

        defaultWalletId = fallback?.id ?? null;
        await tx
          .update(users)
          .set({ defaultWalletId, updatedAt: new Date() })
          .where(eq(users.id, auth.user.id));
      }

      return { wallet: updated, defaultWalletId };
    });

    if (!result) {
      return apiError("NOT_FOUND", "Wallet not found.", 404);
    }

    return apiSuccess(result);
  } catch (error) {
    console.error("PATCH /api/wallets/[id] failed:", error);
    return apiError("INTERNAL_ERROR", "Failed to update wallet.", 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return apiError("VALIDATION_ERROR", "Invalid wallet ID.", 400);
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: wallets.id })
        .from(wallets)
        .where(and(eq(wallets.id, id), eq(wallets.userId, auth.user.id)))
        .limit(1);

      if (!existing) {
        return { status: "not_found" as const };
      }

      const [txCount] = await tx
        .select({ total: count() })
        .from(transactions)
        .where(
          and(
            eq(transactions.userId, auth.user.id),
            or(eq(transactions.walletId, id), eq(transactions.toWalletId, id)),
          ),
        );

      const [recurringCount] = await tx
        .select({ total: count() })
        .from(recurringRules)
        .where(
          and(
            eq(recurringRules.userId, auth.user.id),
            eq(recurringRules.walletId, id),
          ),
        );

      const [paymentCount] = await tx
        .select({ total: count() })
        .from(receivablePayments)
        .where(
          and(
            eq(receivablePayments.userId, auth.user.id),
            eq(receivablePayments.walletId, id),
          ),
        );

      const totalLinked =
        (txCount?.total ?? 0) +
        (recurringCount?.total ?? 0) +
        (paymentCount?.total ?? 0);

      if (totalLinked > 0) {
        return { status: "conflict" as const };
      }

      const [userRow] = await tx
        .select({ defaultWalletId: users.defaultWalletId })
        .from(users)
        .where(eq(users.id, auth.user.id))
        .limit(1);

      await tx
        .delete(wallets)
        .where(and(eq(wallets.id, id), eq(wallets.userId, auth.user.id)));

      let defaultWalletId = userRow?.defaultWalletId ?? null;
      if (defaultWalletId === id) {
        const [fallback] = await tx
          .select({ id: wallets.id })
          .from(wallets)
          .where(
            and(
              eq(wallets.userId, auth.user.id),
              eq(wallets.isArchived, false),
            ),
          )
          .orderBy(asc(wallets.createdAt))
          .limit(1);

        defaultWalletId = fallback?.id ?? null;
        await tx
          .update(users)
          .set({ defaultWalletId, updatedAt: new Date() })
          .where(eq(users.id, auth.user.id));
      }

      return { status: "deleted" as const, defaultWalletId };
    });

    if (result.status === "not_found") {
      return apiError("NOT_FOUND", "Wallet not found.", 404);
    }

    if (result.status === "conflict") {
      return apiError(
        "CONFLICT",
        "This wallet has linked transactions. Archive it instead to preserve history.",
        409,
      );
    }

    return apiSuccess({ deletedId: id, defaultWalletId: result.defaultWalletId });
  } catch (error) {
    console.error("DELETE /api/wallets/[id] failed:", error);
    return apiError("INTERNAL_ERROR", "Failed to delete wallet.", 500);
  }
}
