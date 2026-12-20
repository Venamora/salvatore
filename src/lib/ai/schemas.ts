import { z } from "zod";
import { MANUAL_TRANSACTION_TYPES } from "@/lib/validation/finance";

export const AI_CONFIDENCE_LEVELS = ["high", "medium", "low"] as const;

export const parseTextRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Please enter a transaction description.")
    .max(500, "Description must be 500 characters or fewer."),
});

export const rawAiParsedTransactionSchema = z.object({
  type: z.enum(MANUAL_TRANSACTION_TYPES),
  amount: z.number().finite().min(0),
  transferFee: z.number().finite().min(0).optional().default(0),
  merchant: z.string().trim().max(120).optional().default(""),
  categoryId: z.string().nullable().optional().default(null),
  walletId: z.string().nullable().optional().default(null),
  toWalletId: z.string().nullable().optional().default(null),
  occurredAt: z.string().nullable().optional().default(null),
  note: z.string().trim().max(500).nullable().optional().default(null),
  confidence: z.enum(AI_CONFIDENCE_LEVELS).optional().default("medium"),
});

export const parsedTransactionDraftSchema = z.object({
  type: z.enum(MANUAL_TRANSACTION_TYPES),
  amount: z.number().int().min(0),
  transferFee: z.number().int().min(0),
  merchant: z.string().max(120),
  categoryId: z.string().uuid().nullable(),
  walletId: z.string().uuid().nullable(),
  toWalletId: z.string().uuid().nullable(),
  occurredAt: z.string().datetime({ offset: true }),
  note: z.string().max(500).nullable(),
});

export const parseTextResultSchema = z.object({
  draft: parsedTransactionDraftSchema,
  confidence: z.enum(AI_CONFIDENCE_LEVELS),
});

export const createApiTokenSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Token name is required.")
    .max(48, "Token name must be 48 characters or fewer."),
});

export const shortcutsQuickAddSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Transaction text is required.")
    .max(500),
  autoSave: z.boolean().optional().default(true),
});

export type RawAiParsedTransaction = z.infer<typeof rawAiParsedTransactionSchema>;
export type ParsedTransactionDraft = z.infer<typeof parsedTransactionDraftSchema>;
export type ParseTextResult = z.infer<typeof parseTextResultSchema>;
export type AiConfidence = (typeof AI_CONFIDENCE_LEVELS)[number];
export type CreateApiTokenInput = z.infer<typeof createApiTokenSchema>;
export type ShortcutsQuickAddInput = z.infer<typeof shortcutsQuickAddSchema>;
