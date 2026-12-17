import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { apiSuccess, apiValidationError } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import {
  categories,
  receivables,
  splitBills,
  transactions,
  users,
  wallets,
} from "@/lib/db/schema";
import {
  getJakartaMonthBoundsUtc,
  getJakartaMonthKey,
} from "@/lib/format";
import { monthKeySchema } from "@/lib/validation/finance";

export async function GET(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawMonth = searchParams.get("month") ?? getJakartaMonthKey();
  const monthParsed = monthKeySchema.safeParse(rawMonth);
  if (!monthParsed.success) {
    return apiValidationError(monthParsed.error);
  }

  const month = monthParsed.data;
  const { start, end } = getJakartaMonthBoundsUtc(month);

  const [
    userRow,
    allUserWallets,
    userCategories,
    monthCashflowRows,
    openReceivableRows,
    recentTxRows,
    userSplitBills,
  ] = await Promise.all([
    db
      .select({ defaultWalletId: users.defaultWalletId })
      .from(users)
      .where(eq(users.id, auth.user.id))
      .limit(1),
    db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, auth.user.id))
      .orderBy(asc(wallets.createdAt)),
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
      .select({
        type: transactions.type,
        totalCash: sql<number>`COALESCE(SUM(${transactions.cashAmount}), 0)::bigint`,
        totalPersonal: sql<number>`COALESCE(SUM(${transactions.personalAmount}), 0)::bigint`,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, auth.user.id),
          gte(transactions.occurredAt, start),
          lt(transactions.occurredAt, end),
        ),
      )
      .groupBy(transactions.type),
    db
      .select({
        contactId: receivables.contactId,
        remaining: sql<number>`(${receivables.amountOwed} - ${receivables.amountPaid})::bigint`,
      })
      .from(receivables)
      .where(
        and(
          eq(receivables.userId, auth.user.id),
          inArray(receivables.status, ["unpaid", "partial"]),
        ),
      ),
    db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, auth.user.id))
      .orderBy(desc(transactions.occurredAt), desc(transactions.createdAt))
      .limit(5),
    db
      .select({ transactionId: splitBills.transactionId })
      .from(splitBills)
      .where(eq(splitBills.userId, auth.user.id)),
  ]);

  const activeWallets = allUserWallets.filter((w) => !w.isArchived);
  // True Net Worth sums all active wallets (including negative credit card balances)
  const netWorth = activeWallets.reduce((sum, w) => sum + w.balance, 0);

  let income = 0;
  let personalSpend = 0;
  for (const row of monthCashflowRows) {
    if (row.type === "income") {
      income += Number(row.totalCash);
    } else if (row.type === "expense" || row.type === "transfer") {
      personalSpend += Number(row.totalPersonal);
    }
    // receivable_settlement is deliberately excluded from both income and spend
  }

  let totalOwed = 0;
  const openContacts = new Set<string>();
  for (const r of openReceivableRows) {
    const rem = Number(r.remaining);
    if (rem > 0) {
      totalOwed += rem;
      openContacts.add(r.contactId);
    }
  }

  const walletMap = new Map(
    allUserWallets.map((w) => [
      w.id,
      {
        id: w.id,
        name: w.name,
        type: w.type,
        colorPreset: w.colorPreset,
        icon: w.icon,
      },
    ]),
  );
  const categoryMap = new Map(userCategories.map((c) => [c.id, c]));
  const splitTxSet = new Set(userSplitBills.map((s) => s.transactionId));

  const recentTransactions = recentTxRows.map((row) => ({
    ...row,
    wallet: walletMap.get(row.walletId) ?? null,
    toWallet: row.toWalletId ? (walletMap.get(row.toWalletId) ?? null) : null,
    category: row.categoryId ? (categoryMap.get(row.categoryId) ?? null) : null,
    isSplitBill: splitTxSet.has(row.id),
  }));

  return apiSuccess({
    month,
    netWorth,
    defaultWalletId: userRow[0]?.defaultWalletId ?? null,
    wallets: activeWallets,
    cashflow: {
      income,
      personalSpend,
      netChange: income - personalSpend,
    },
    receivablesSummary: {
      totalOwed,
      contactCount: openContacts.size,
    },
    recentTransactions,
  });
}
