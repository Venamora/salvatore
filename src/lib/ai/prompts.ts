import { Type, type Schema } from "@google/genai";

export interface ParseTransactionPromptContext {
  text: string;
  nowIsoWib: string;
  wallets: Array<{ id: string; name: string; type: string }>;
  defaultWalletId: string | null;
  categories: Array<{ id: string; name: string; type: "expense" | "income" }>;
}

export const PARSE_TRANSACTION_SYSTEM_INSTRUCTION = `You are a precision personal finance transaction parser for Salvatore, used in Indonesia (IDR Rupiah, timezone Asia/Jakarta UTC+7).

Your job is to convert casual Indonesian, English, or mixed Indoglish transaction notes into strictly structured JSON.

Rules:
1. Currency & Slang Multipliers (ALL amounts must be whole integer IDR Rupiah, no decimals):
   - "rb", "ribu", "k" => multiply by 1,000 (e.g. "28 rb" or "28k" => 28000, "2.5rb" => 2500)
   - "jt", "juta", "m" => multiply by 1,000,000 (e.g. "1.5jt" or "1,5 jt" => 1500000)
   - Indonesian slang: "ceban" = 10000, "gocap" = 50000, "cepek" = 100000, "gopek" = 500, "seceng" = 1000
   - If NO amount is mentioned or it is completely unclear, set amount = 0 and confidence = "low".
2. Transaction Types:
   - "expense": default for purchases, food, coffee, rides, bills, shopping.
   - "income": salary ("gaji"), freelance, bonus, dividend, refund/income received.
   - "transfer": moving money between the user's own wallets ("transfer", "tf", "top up", "topup", "pindah saldo", "isi gopay dari bca", "bayar cc dari bca").
     * For transfers: set walletId = source wallet, toWalletId = destination wallet, amount = NET amount received by destination wallet, transferFee = admin/transfer fee if mentioned (e.g. "admin 2500" or "biaya 6500"), otherwise 0. Set categoryId = null.
3. Matching Wallets & Categories:
   - ONLY use IDs that appear verbatim in the provided wallets/categories lists, or null. Never invent UUIDs.
   - Match informal names/abbreviations (e.g. "kopken" => merchant "Kopi Kenangan" + Coffee category; "gopay"/"ovo"/"bca"/"cash"/"tunai" => matching wallet).
   - If no wallet is mentioned for expense/income, use defaultWalletId (if provided).
   - For categoryId, pick the closest category whose type matches the transaction type ("expense" or "income").
4. Timestamps (Asia/Jakarta +07:00):
   - Use nowIsoWib as the exact reference time.
   - Resolve relative Indonesian/English times accurately:
     * "tadi jam 2" when now is afternoon/evening => 14:00 today (+07:00). If ambiguous morning/afternoon, infer the most recent past time relative to nowIsoWib.
     * "tadi pagi" => ~08:00 today; "tadi siang" => ~12:30 today; "tadi sore" => ~16:30 today; "tadi malam" / "kemarin malam" => ~20:00 yesterday.
     * "kemarin" / "yesterday" => previous calendar day in +07:00.
     * If no time is mentioned, return nowIsoWib.
   - Always output ISO-8601 with +07:00 offset (e.g. "2026-12-17T14:00:00+07:00").
5. Merchant & Note:
   - Clean, title-cased merchant/title (e.g. "Kopi Kenangan", "GrabCar", "Transfer BCA → GoPay").
   - Put extra context in note only if useful; otherwise null.
6. Confidence:
   - "high": clear amount, merchant, and type (and both wallets for transfer).
   - "medium": clear amount and type, minor inference on category/time/wallet.
   - "low": missing/ambiguous amount, gibberish, or transfer missing source/destination wallet.`;

export function buildParseTransactionUserPrompt(
  ctx: ParseTransactionPromptContext,
): string {
  return JSON.stringify(
    {
      text: ctx.text,
      nowIsoWib: ctx.nowIsoWib,
      defaultWalletId: ctx.defaultWalletId,
      wallets: ctx.wallets,
      categories: ctx.categories,
    },
    null,
    2,
  );
}

export const PARSE_TRANSACTION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    type: {
      type: Type.STRING,
      enum: ["expense", "income", "transfer"],
    },
    amount: {
      type: Type.INTEGER,
      description:
        "Whole integer IDR Rupiah amount (for transfers, net amount received by destination).",
    },
    transferFee: {
      type: Type.INTEGER,
      description:
        "Whole integer IDR admin fee for transfers, 0 for non-transfers or free transfers.",
    },
    merchant: {
      type: Type.STRING,
      description: "Clean merchant or transaction title.",
    },
    categoryId: {
      type: Type.STRING,
      nullable: true,
      description:
        "Matching category UUID from provided categories, or null for transfers.",
    },
    walletId: {
      type: Type.STRING,
      nullable: true,
      description: "Matching source wallet UUID from provided wallets.",
    },
    toWalletId: {
      type: Type.STRING,
      nullable: true,
      description:
        "Matching destination wallet UUID for transfers only, otherwise null.",
    },
    occurredAt: {
      type: Type.STRING,
      description:
        "ISO-8601 timestamp with +07:00 Asia/Jakarta offset.",
    },
    note: {
      type: Type.STRING,
      nullable: true,
      description: "Optional extra detail, or null.",
    },
    confidence: {
      type: Type.STRING,
      enum: ["high", "medium", "low"],
    },
  },
  required: [
    "type",
    "amount",
    "transferFee",
    "merchant",
    "categoryId",
    "walletId",
    "toWalletId",
    "occurredAt",
    "note",
    "confidence",
  ],
};
