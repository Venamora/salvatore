import { z } from "zod";

export const WALLET_TYPES = ["bank", "ewallet", "cash", "credit"] as const;
export const WALLET_COLOR_PRESETS = [
  "ocean-blue",
  "aqua-mint",
  "royal-violet",
  "sunset-coral",
  "graphite-cash",
  "obsidian-card",
] as const;

export const MANUAL_TRANSACTION_TYPES = [
  "expense",
  "income",
  "transfer",
] as const;

export const ALL_TRANSACTION_TYPES = [
  "expense",
  "income",
  "transfer",
  "receivable_settlement",
] as const;

export const monthKeySchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Month must be in YYYY-MM format.");

export const createWalletSchema = z.object({
  name: z.string().trim().min(1, "Wallet name is required.").max(48),
  type: z.enum(WALLET_TYPES),
  initialBalance: z
    .number()
    .int("Balance must be a whole Rupiah integer.")
    .min(-9_000_000_000_000)
    .max(9_000_000_000_000),
  colorPreset: z.enum(WALLET_COLOR_PRESETS).default("ocean-blue"),
  icon: z.string().trim().min(1).max(32).default("wallet"),
  isDefault: z.boolean().optional(),
});

export const updateWalletSchema = z.object({
  name: z.string().trim().min(1).max(48).optional(),
  type: z.enum(WALLET_TYPES).optional(),
  colorPreset: z.enum(WALLET_COLOR_PRESETS).optional(),
  icon: z.string().trim().min(1).max(32).optional(),
  isArchived: z.boolean().optional(),
  isDefault: z.boolean().optional(),
});

const baseTransactionFields = {
  type: z.enum(MANUAL_TRANSACTION_TYPES),
  walletId: z.string().uuid("Select a valid source wallet."),
  toWalletId: z.string().uuid("Select a valid destination wallet.").nullable().optional(),
  categoryId: z.string().uuid("Select a valid category.").nullable().optional(),
  cashAmount: z
    .number()
    .int("Amount must be a whole Rupiah integer.")
    .positive("Amount must be greater than zero.")
    .max(9_000_000_000_000),
  transferFee: z
    .number()
    .int("Transfer fee must be a whole Rupiah integer.")
    .min(0)
    .max(9_000_000_000_000)
    .default(0),
  merchant: z.string().trim().min(1, "Merchant or title is required.").max(120),
  note: z.string().trim().max(500).nullable().optional(),
  rawInput: z.string().trim().max(500).nullable().optional(),
  occurredAt: z.string().datetime({ offset: true, message: "Invalid timestamp." }),
};

function refineTransactionPayload(
  data: {
    type: (typeof MANUAL_TRANSACTION_TYPES)[number];
    walletId: string;
    toWalletId?: string | null;
    cashAmount: number;
    transferFee: number;
  },
  ctx: z.RefinementCtx,
) {
  if (data.type === "transfer") {
    if (!data.toWalletId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toWalletId"],
        message: "Destination wallet is required for transfers.",
      });
    } else if (data.toWalletId === data.walletId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toWalletId"],
        message: "Destination wallet must be different from source wallet.",
      });
    }
    if (data.transferFee >= data.cashAmount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["transferFee"],
        message: "Transfer fee must be smaller than total debited amount.",
      });
    }
  } else {
    if (data.transferFee !== 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["transferFee"],
        message: "Transfer fee is only valid for transfer transactions.",
      });
    }
  }
}

export const createTransactionSchema = z
  .object(baseTransactionFields)
  .superRefine(refineTransactionPayload);

export const updateTransactionSchema = z
  .object(baseTransactionFields)
  .superRefine(refineTransactionPayload);

export const transactionsQuerySchema = z.object({
  month: monthKeySchema.optional(),
  walletId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
  type: z.enum(ALL_TRANSACTION_TYPES).optional(),
  search: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

export type CreateWalletInput = z.infer<typeof createWalletSchema>;
export type UpdateWalletInput = z.infer<typeof updateWalletSchema>;
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type TransactionsQuery = z.infer<typeof transactionsQuerySchema>;
