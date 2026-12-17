import { and, desc, eq, gte, ilike, lt, or, type SQL } from "drizzle-orm";
import {
  apiError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api/response";
import { requireSession } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import {
  categories,
  splitBills,
  transactions,
  wallets,
} from "@/lib/db/schema";
import {
  applyWalletDeltas,
  computePersonalAmount,
  computeTransactionDeltas,
} from "@/lib/domain/wallet-accounting";
import { getJakartaMonthBoundsUtc } from "@/lib/format";
import {
  createTransactionSchema,
  transactionsQuerySchema,
} from "@/lib/validation/finance";

export async function GET(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawQuery = {
    month: searchParams.get("month") || undefined,
    walletId: searchParams.get("walletId") || undefined,
    categoryId: searchParams.get("categoryId") || undefined,
    type: searchParams.get("type") || undefined,
    search: searchParams.get("search") || undefined,
    limit: searchParams.get("limit") || undefined,
    offset: searchParams.get("offset") || undefined,
  };

  const parsed = transactionsQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return apiValidationError(parsed.error);
  }

  const query = parsed.data;
  const conditions: SQL[] = [eq(transactions.userId, auth.user.id)];

  if (query.month) {
    const { start, end } = getJakartaMonthBoundsUtc(query.month);
    conditions.push(gte(transactions.occurredAt, start));
    conditions.push(lt(transactions.occurredAt, end));
  }

  if (query.walletId) {
    const walletMatch = or(
      eq(transactions.walletId, query.walletId),
      eq(transactions.toWalletId, query.walletId),
    );
    if (walletMatch) conditions.push(walletMatch);
  }

  if (query.categoryId) {
    conditions.push(eq(transactions.categoryId, query.categoryId));
  }

  if (query.type) {
    conditions.push(eq(transactions.type, query.type));
  }

  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchMatch = or(
      ilike(transactions.merchant, pattern),
      ilike(transactions.note, pattern),
    );
    if (searchMatch) conditions.push(searchMatch);
  }

  const [txRows, userWallets, userCategories, userSplitBills] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(and(...conditions))
      .orderBy(desc(transactions.occurredAt), desc(transactions.createdAt))
      .limit(query.limit)
      .offset(query.offset),
    db
      .select({
        id: wallets.id,
        name: wallets.name,
        type: wallets.type,
        colorPreset: wallets.colorPreset,
        icon: wallets.icon,
      })
      .from(wallets)
      .where(eq(wallets.userId, auth.user.id)),
    db
      .select({
        id: categories.id,
        name: categories.name,
        type: categories.type,
        icon: categories.icon,
        color: categories.color,
      })
      .from(categories)
      .where(eq(categories.userId, auth.user.id)),
    db
      .select({ transactionId: splitBills.transactionId })
      .from(splitBills)
      .where(eq(splitBills.userId, auth.user.id)),
  ]);

  const walletMap = new Map(userWallets.map((w) => [w.id, w]));
  const categoryMap = new Map(userCategories.map((c) => [c.id, c]));
  const splitTxSet = new Set(userSplitBills.map((s) => s.transactionId));

  const enriched = txRows.map((row) => ({
    ...row,
    wallet: walletMap.get(row.walletId) ?? null,
    toWallet: row.toWalletId ? (walletMap.get(row.toWalletId) ?? null) : null,
    category: row.categoryId ? (categoryMap.get(row.categoryId) ?? null) : null,
    isSplitBill: splitTxSet.has(row.id),
  }));

  return apiSuccess({ transactions: enriched });
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createTransactionSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error);
  }

  const input = parsed.data;
  const toWalletId = input.type === "transfer" ? (input.toWalletId ?? null) : null;
  const transferFee = input.type === "transfer" ? input.transferFee : 0;
  const categoryId = input.type === "transfer" ? null : (input.categoryId ?? null);

  try {
    const result = await db.transaction(async (tx) => {
      // Verify wallet ownership & active status
      const [sourceWallet] = await tx
        .select({ id: wallets.id, isArchived: wallets.isArchived })
        .from(wallets)
        .where(
          and(eq(wallets.id, input.walletId), eq(wallets.userId, auth.user.id)),
        )
        .limit(1);

      if (!sourceWallet || sourceWallet.isArchived) {
        return { error: "Selected source wallet is unavailable." as const };
      }

      if (toWalletId) {
        const [destWallet] = await tx
          .select({ id: wallets.id, isArchived: wallets.isArchived })
          .from(wallets)
          .where(
            and(eq(wallets.id, toWalletId), eq(wallets.userId, auth.user.id)),
          )
          .limit(1);

        if (!destWallet || destWallet.isArchived) {
          return {
            error: "Selected destination wallet is unavailable." as const,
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
          return { error: "Selected category was not found." as const };
        }
      }

      const personalAmount = computePersonalAmount({
        type: input.type,
        cashAmount: input.cashAmount,
        transferFee,
      });

      const deltas = computeTransactionDeltas({
        type: input.type,
        walletId: input.walletId,
        toWalletId,
        cashAmount: input.cashAmount,
        transferFee,
      });

      const [created] = await tx
        .insert(transactions)
        .values({
          userId: auth.user.id,
          walletId: input.walletId,
          toWalletId,
          categoryId,
          type: input.type,
          cashAmount: input.cashAmount,
          transferFee,
          personalAmount,
          merchant: input.merchant,
          note: input.note?.trim() ? input.note.trim() : null,
          rawInput: input.rawInput ?? null,
          occurredAt: new Date(input.occurredAt),
        })
        .returning();

      await applyWalletDeltas(tx, auth.user.id, deltas);

      return { transaction: created };
    });

    if ("error" in result && result.error) {
      return apiError("VALIDATION_ERROR", result.error, 400);
    }

    return apiSuccess(result, 201);
  } catch (error) {
    console.error("POST /api/transactions failed:", error);
    return apiError("INTERNAL_ERROR", "Failed to save transaction.", 500);
  }
}
