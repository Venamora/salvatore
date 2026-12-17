import { describe, expect, it } from "vitest";
import {
  computeEditDeltas,
  computePersonalAmount,
  computeReversalDeltas,
  computeTransactionDeltas,
} from "../wallet-accounting";

describe("wallet-accounting domain engine", () => {
  const BCA = "wallet-bca";
  const GOPAY = "wallet-gopay";
  const CASH = "wallet-cash";
  const VISA = "wallet-visa";

  describe("computePersonalAmount", () => {
    it("uses full cashAmount for standard expenses", () => {
      expect(
        computePersonalAmount({ type: "expense", cashAmount: 50_000 }),
      ).toBe(50_000);
    });

    it("uses ownerShareAmount for split-bill expenses", () => {
      expect(
        computePersonalAmount({
          type: "expense",
          cashAmount: 300_000,
          ownerShareAmount: 100_000,
        }),
      ).toBe(100_000);
    });

    it("returns 0 for income and receivable settlements", () => {
      expect(
        computePersonalAmount({ type: "income", cashAmount: 12_000_000 }),
      ).toBe(0);
      expect(
        computePersonalAmount({
          type: "receivable_settlement",
          cashAmount: 120_000,
        }),
      ).toBe(0);
    });

    it("returns transferFee only for transfers", () => {
      expect(
        computePersonalAmount({
          type: "transfer",
          cashAmount: 100_000,
          transferFee: 0,
        }),
      ).toBe(0);
      expect(
        computePersonalAmount({
          type: "transfer",
          cashAmount: 102_500,
          transferFee: 2_500,
        }),
      ).toBe(2_500);
    });
  });

  describe("computeTransactionDeltas", () => {
    it("deducts source wallet on expense", () => {
      const deltas = computeTransactionDeltas({
        type: "expense",
        walletId: GOPAY,
        cashAmount: 50_000,
      });
      expect(Object.fromEntries(deltas)).toEqual({ [GOPAY]: -50_000 });
    });

    it("credits wallet on income and receivable settlement", () => {
      const incomeDeltas = computeTransactionDeltas({
        type: "income",
        walletId: BCA,
        cashAmount: 12_000_000,
      });
      expect(Object.fromEntries(incomeDeltas)).toEqual({ [BCA]: 12_000_000 });

      const settleDeltas = computeTransactionDeltas({
        type: "receivable_settlement",
        walletId: GOPAY,
        cashAmount: 120_000,
      });
      expect(Object.fromEntries(settleDeltas)).toEqual({ [GOPAY]: 120_000 });
    });

    it("handles transfer without fee", () => {
      const deltas = computeTransactionDeltas({
        type: "transfer",
        walletId: BCA,
        toWalletId: GOPAY,
        cashAmount: 100_000,
        transferFee: 0,
      });
      expect(Object.fromEntries(deltas)).toEqual({
        [BCA]: -100_000,
        [GOPAY]: 100_000,
      });
    });

    it("handles transfer with admin fee (source pays total, dest receives net)", () => {
      const deltas = computeTransactionDeltas({
        type: "transfer",
        walletId: BCA,
        toWalletId: GOPAY,
        cashAmount: 102_500,
        transferFee: 2_500,
      });
      expect(Object.fromEntries(deltas)).toEqual({
        [BCA]: -102_500,
        [GOPAY]: 100_000,
      });
    });

    it("rejects invalid transfer invariants", () => {
      expect(() =>
        computeTransactionDeltas({
          type: "transfer",
          walletId: BCA,
          toWalletId: BCA,
          cashAmount: 100_000,
        }),
      ).toThrow();

      expect(() =>
        computeTransactionDeltas({
          type: "transfer",
          walletId: BCA,
          toWalletId: GOPAY,
          cashAmount: 2_500,
          transferFee: 2_500,
        }),
      ).toThrow();
    });
  });

  describe("computeReversalDeltas & computeEditDeltas", () => {
    it("reverts transfer with fee cleanly on delete", () => {
      const reversed = computeReversalDeltas({
        type: "transfer",
        walletId: BCA,
        toWalletId: GOPAY,
        cashAmount: 102_500,
        transferFee: 2_500,
      });
      expect(Object.fromEntries(reversed)).toEqual({
        [BCA]: 102_500,
        [GOPAY]: -100_000,
      });
    });

    it("computes net delta when editing expense amount on same wallet", () => {
      const net = computeEditDeltas(
        { type: "expense", walletId: GOPAY, cashAmount: 50_000 },
        { type: "expense", walletId: GOPAY, cashAmount: 75_000 },
      );
      expect(Object.fromEntries(net)).toEqual({ [GOPAY]: -25_000 });
    });

    it("omits wallet from delta map when edit produces zero net change", () => {
      const net = computeEditDeltas(
        { type: "expense", walletId: GOPAY, cashAmount: 50_000 },
        { type: "expense", walletId: GOPAY, cashAmount: 50_000 },
      );
      expect(net.size).toBe(0);
    });

    it("reverts old wallet and deducts new wallet when changing wallet on edit", () => {
      const net = computeEditDeltas(
        { type: "expense", walletId: GOPAY, cashAmount: 50_000 },
        { type: "expense", walletId: BCA, cashAmount: 50_000 },
      );
      expect(Object.fromEntries(net)).toEqual({
        [GOPAY]: 50_000,
        [BCA]: -50_000,
      });
    });

    it("handles switching type from expense to income on same wallet", () => {
      const net = computeEditDeltas(
        { type: "expense", walletId: BCA, cashAmount: 100_000 },
        { type: "income", walletId: BCA, cashAmount: 100_000 },
      );
      expect(Object.fromEntries(net)).toEqual({ [BCA]: 200_000 });
    });

    it("handles switching type from expense to transfer across 3 wallets", () => {
      const net = computeEditDeltas(
        { type: "expense", walletId: CASH, cashAmount: 50_000 },
        {
          type: "transfer",
          walletId: BCA,
          toWalletId: GOPAY,
          cashAmount: 102_500,
          transferFee: 2_500,
        },
      );
      expect(Object.fromEntries(net)).toEqual({
        [CASH]: 50_000,
        [BCA]: -102_500,
        [GOPAY]: 100_000,
      });
    });

    it("handles switching transfer wallets across 4 wallets accurately", () => {
      const net = computeEditDeltas(
        {
          type: "transfer",
          walletId: BCA,
          toWalletId: GOPAY,
          cashAmount: 102_500,
          transferFee: 2_500,
        },
        {
          type: "transfer",
          walletId: VISA,
          toWalletId: CASH,
          cashAmount: 200_000,
          transferFee: 0,
        },
      );
      expect(Object.fromEntries(net)).toEqual({
        [BCA]: 102_500,
        [GOPAY]: -100_000,
        [VISA]: -200_000,
        [CASH]: 200_000,
      });
    });
  });
});
