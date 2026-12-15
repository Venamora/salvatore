export const queryKeys = {
  dashboard: (month: string) => ["dashboard", month] as const,
  wallets: ["wallets"] as const,
  categories: ["categories"] as const,
  transactions: (filters: Record<string, unknown>) =>
    ["transactions", filters] as const,
  receivables: ["receivables"] as const,
  contacts: ["contacts"] as const,
  budgets: (month: string) => ["budgets", month] as const,
  recurring: ["recurring"] as const,
  paymentProfiles: ["payment-profiles"] as const,
  apiTokens: ["api-tokens"] as const,
} as const;
