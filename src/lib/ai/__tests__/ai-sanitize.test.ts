import { describe, expect, it } from "vitest";
import {
  formatShortcutSummary,
  isDraftAutoSavable,
  sanitizeParsedDraft,
} from "../sanitize";

const WALLET_BCA = "11111111-1111-4111-8111-111111111111";
const WALLET_GOPAY = "22222222-2222-4222-8222-222222222222";
const CAT_COFFEE = "33333333-3333-4333-8333-333333333333";
const CAT_OTHER_EXPENSE = "44444444-4444-4444-8444-444444444444";
const CAT_SALARY = "55555555-5555-4555-8555-555555555555";

const CTX = {
  nowIsoWib: "2026-12-17T16:00:00+07:00",
  defaultWalletId: WALLET_BCA,
  wallets: [
    { id: WALLET_BCA, name: "BCA", type: "bank" },
    { id: WALLET_GOPAY, name: "GoPay", type: "ewallet" },
  ],
  categories: [
    { id: CAT_COFFEE, name: "Coffee", type: "expense" as const },
    { id: CAT_OTHER_EXPENSE, name: "Other", type: "expense" as const },
    { id: CAT_SALARY, name: "Salary", type: "income" as const },
  ],
};

describe("ai draft sanitizer & shortcuts helpers", () => {
  it("preserves a clean expense draft with valid IDs", () => {
    const result = sanitizeParsedDraft(
      {
        type: "expense",
        amount: 28_000,
        transferFee: 0,
        merchant: "Kopi Kenangan",
        categoryId: CAT_COFFEE,
        walletId: WALLET_GOPAY,
        toWalletId: null,
        occurredAt: "2026-12-17T14:00:00+07:00",
        note: null,
        confidence: "high",
      },
      CTX,
    );

    expect(result.confidence).toBe("high");
    expect(result.draft.amount).toBe(28_000);
    expect(result.draft.walletId).toBe(WALLET_GOPAY);
    expect(result.draft.categoryId).toBe(CAT_COFFEE);
    expect(result.draft.occurredAt).toBe("2026-12-17T07:00:00.000Z");
    expect(isDraftAutoSavable(result)).toBe(true);
  });

  it("falls back safely when LLM hallucinates walletId or wrong-type categoryId", () => {
    const result = sanitizeParsedDraft(
      {
        type: "expense",
        amount: 45_000,
        transferFee: 1_000, // should be zeroed for non-transfer
        merchant: "GrabCar",
        categoryId: CAT_SALARY, // income category on an expense
        walletId: "99999999-9999-4999-8999-999999999999",
        toWalletId: WALLET_GOPAY, // should be cleared for non-transfer
        occurredAt: "not-a-date",
        note: "  to office  ",
        confidence: "high",
      },
      CTX,
    );

    expect(result.draft.walletId).toBe(WALLET_BCA);
    expect(result.draft.toWalletId).toBeNull();
    expect(result.draft.transferFee).toBe(0);
    expect(result.draft.categoryId).toBe(CAT_OTHER_EXPENSE);
    expect(result.draft.note).toBe("to office");
    expect(result.draft.occurredAt).toBe("2026-12-17T09:00:00.000Z");
    expect(result.confidence).toBe("medium");
  });

  it("sanitizes valid transfers with admin fee and builds default title", () => {
    const result = sanitizeParsedDraft(
      {
        type: "transfer",
        amount: 200_000,
        transferFee: 2_500,
        merchant: "",
        categoryId: CAT_COFFEE, // cleared on transfer
        walletId: WALLET_BCA,
        toWalletId: WALLET_GOPAY,
        occurredAt: "2026-12-17T15:30:00+07:00",
        note: null,
        confidence: "high",
      },
      CTX,
    );

    expect(result.draft.type).toBe("transfer");
    expect(result.draft.categoryId).toBeNull();
    expect(result.draft.transferFee).toBe(2_500);
    expect(result.draft.merchant).toBe("Transfer BCA → GoPay");
    expect(isDraftAutoSavable(result)).toBe(true);
  });

  it("downgrades confidence to low and blocks auto-save when transfer destination is invalid or same as source", () => {
    const result = sanitizeParsedDraft(
      {
        type: "transfer",
        amount: 100_000,
        transferFee: 0,
        merchant: "Transfer",
        categoryId: null,
        walletId: WALLET_BCA,
        toWalletId: WALLET_BCA,
        occurredAt: "2026-12-17T15:30:00+07:00",
        note: null,
        confidence: "high",
      },
      CTX,
    );

    expect(result.draft.toWalletId).toBeNull();
    expect(result.confidence).toBe("low");
    expect(isDraftAutoSavable(result)).toBe(false);
  });

  it("blocks auto-save when amount is 0 or confidence is low", () => {
    const zeroResult = sanitizeParsedDraft(
      {
        type: "expense",
        amount: 0,
        transferFee: 0,
        merchant: "Something",
        categoryId: CAT_OTHER_EXPENSE,
        walletId: WALLET_BCA,
        toWalletId: null,
        occurredAt: "2026-12-17T15:30:00+07:00",
        note: null,
        confidence: "high",
      },
      CTX,
    );

    expect(zeroResult.confidence).toBe("low");
    expect(isDraftAutoSavable(zeroResult)).toBe(false);
  });

  it("formats concise iOS Shortcuts notification summaries", () => {
    const expenseSummary = formatShortcutSummary({
      draft: {
        type: "expense",
        amount: 28_000,
        transferFee: 0,
        merchant: "Kopi Kenangan",
        categoryId: CAT_COFFEE,
        walletId: WALLET_GOPAY,
        toWalletId: null,
        occurredAt: "2026-12-17T07:00:00.000Z",
        note: null,
      },
      walletName: "GoPay",
    });
    expect(expenseSummary).toBe("Saved: Kopi Kenangan -Rp 28.000 (GoPay)");

    const transferSummary = formatShortcutSummary({
      draft: {
        type: "transfer",
        amount: 200_000,
        transferFee: 2_500,
        merchant: "Transfer BCA → GoPay",
        categoryId: null,
        walletId: WALLET_BCA,
        toWalletId: WALLET_GOPAY,
        occurredAt: "2026-12-17T07:00:00.000Z",
        note: null,
      },
      walletName: "BCA",
      toWalletName: "GoPay",
    });
    expect(transferSummary).toBe(
      "Saved transfer: BCA → GoPay Rp 200.000 + fee Rp 2.500",
    );
  });
});
