import { and, eq, or, sql } from "drizzle-orm";
import type { DbTransaction } from "@/lib/db";
import { transactions, wallets } from "@/lib/db/schema";

export type AccountingTransactionType =
  | "expense"
  | "income"
  | "transfer"
  | "receivable_settlement";

export interface AccountingTransactionShape {
  type: AccountingTransactionType;
  walletId: string;
  toWalletId?: string | null;
  cashAmount: number;
  transferFee?: number;
  ownerShareAmount?: number;
}

export type WalletDeltaMap = Map<string, number>;

/**
 * Computes `personal_amount` used for expense analytics and monthly budgets.
 * - expense: ownerShareAmount (for split bills) or full cashAmount
 * - income: 0 (counted in Income analytics via cashAmount)
 * - transfer: transferFee (0 if no fee; never inflates spend or income)
 * - receivable_settlement: 0 (never counts as Income)
 */
export function computePersonalAmount(
  tx: Pick<
    AccountingTransactionShape,
    "type" | "cashAmount" | "transferFee" | "ownerShareAmount"
  >,
): number {
  const cashAmount = Math.trunc(tx.cashAmount);
  const transferFee = Math.trunc(tx.transferFee ?? 0);

  switch (tx.type) {
    case "expense":
      return tx.ownerShareAmount !== undefined
        ? Math.trunc(tx.ownerShareAmount)
        : cashAmount;
    case "income":
      return 0;
    case "transfer":
      return transferFee;
    case "receivable_settlement":
      return 0;
  }
}

/**
 * Returns the exact signed wallet balance delta(s) produced by applying a transaction.
 */
export function computeTransactionDeltas(
  tx: AccountingTransactionShape,
): WalletDeltaMap {
  const deltas: WalletDeltaMap = new Map();
  const cashAmount = Math.trunc(tx.cashAmount);
  const transferFee = Math.trunc(tx.transferFee ?? 0);

  if (cashAmount <= 0) {
    throw new Error("Transaction cashAmount must be a positive integer.");
  }

  switch (tx.type) {
    case "expense": {
      deltas.set(tx.walletId, -cashAmount);
      break;
    }
    case "income":
    case "receivable_settlement": {
      deltas.set(tx.walletId, cashAmount);
      break;
    }
    case "transfer": {
      if (!tx.toWalletId) {
        throw new Error("Transfer requires toWalletId.");
      }
      if (tx.toWalletId === tx.walletId) {
        throw new Error("Transfer source and destination wallets must differ.");
      }
      if (transferFee < 0 || transferFee >= cashAmount) {
        throw new Error(
          "Transfer fee must be >= 0 and strictly less than cashAmount.",
        );
      }
      deltas.set(tx.walletId, -cashAmount);
      deltas.set(tx.toWalletId, cashAmount - transferFee);
      break;
    }
  }

  return deltas;
}

/**
 * Negates every wallet delta for deleting / reverting a transaction.
 */
export function computeReversalDeltas(
  tx: AccountingTransactionShape,
): WalletDeltaMap {
  const applied = computeTransactionDeltas(tx);
  const reversed: WalletDeltaMap = new Map();
  for (const [walletId, delta] of applied.entries()) {
    reversed.set(walletId, -delta);
  }
  return reversed;
}

/**
 * Computes the net per-wallet balance deltas when updating `oldTx` to `newTx`,
 * supporting amount changes, wallet changes, and type switches across up to 4 wallets.
 */
export function computeEditDeltas(
  oldTx: AccountingTransactionShape,
  newTx: AccountingTransactionShape,
): WalletDeltaMap {
  const net: WalletDeltaMap = new Map();

  for (const [walletId, delta] of computeReversalDeltas(oldTx).entries()) {
    net.set(walletId, (net.get(walletId) ?? 0) + delta);
  }

  for (const [walletId, delta] of computeTransactionDeltas(newTx).entries()) {
    net.set(walletId, (net.get(walletId) ?? 0) + delta);
  }

  for (const [walletId, delta] of net.entries()) {
    if (delta === 0) {
      net.delete(walletId);
    }
  }

  return net;
}

/**
 * Atomically applies per-wallet balance increments inside an active SQL transaction.
 * Verifies every affected wallet exists and belongs to `userId`.
 */
export async function applyWalletDeltas(
  tx: DbTransaction,
  userId: string,
  deltas: WalletDeltaMap,
): Promise<void> {
  // Deterministic wallet lock order prevents deadlocks on concurrent transfers.
  const entries = [...deltas.entries()].sort(([a], [b]) => a.localeCompare(b));

  for (const [walletId, delta] of entries) {
    if (delta === 0) continue;

    const updated = await tx
      .update(wallets)
      .set({
        balance: sql`${wallets.balance} + ${delta}`,
        updatedAt: new Date(),
      })
      .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
      .returning({ id: wallets.id });

    if (updated.length === 0) {
      throw new Error(`Wallet ${walletId} not found for user.`);
    }
  }
}

/**
 * Recomputes a wallet's exact balance from `initialBalance + SUM(all transaction deltas)`
 * and updates `wallets.balance` atomically for audit/reconciliation safety.
 */
export async function reconcileWalletBalance(
  tx: DbTransaction,
  userId: string,
  walletId: string,
): Promise<number> {
  const [wallet] = await tx
    .select({
      id: wallets.id,
      initialBalance: wallets.initialBalance,
    })
    .from(wallets)
    .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)))
    .limit(1);

  if (!wallet) {
    throw new Error(`Wallet ${walletId} not found.`);
  }

  const walletTxs = await tx
    .select({
      type: transactions.type,
      walletId: transactions.walletId,
      toWalletId: transactions.toWalletId,
      cashAmount: transactions.cashAmount,
      transferFee: transactions.transferFee,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        or(
          eq(transactions.walletId, walletId),
          eq(transactions.toWalletId, walletId),
        ),
      ),
    );

  let computedBalance = wallet.initialBalance;
  for (const row of walletTxs) {
    const deltas = computeTransactionDeltas(row);
    computedBalance += deltas.get(walletId) ?? 0;
  }

  await tx
    .update(wallets)
    .set({
      balance: computedBalance,
      updatedAt: new Date(),
    })
    .where(and(eq(wallets.id, walletId), eq(wallets.userId, userId)));

  return computedBalance;
}
