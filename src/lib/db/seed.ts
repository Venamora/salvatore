import type { DbExecutor } from "./index";
import { categories } from "./schema";

export interface DefaultCategorySeed {
  name: string;
  type: "expense" | "income";
  icon: string;
  color: string;
}

export const DEFAULT_CATEGORIES: readonly DefaultCategorySeed[] = [
  // Expense categories
  { name: "Food & Drink", type: "expense", icon: "utensils", color: "#F97316" },
  { name: "Coffee", type: "expense", icon: "coffee", color: "#B45309" },
  { name: "Transport", type: "expense", icon: "car", color: "#007AFF" },
  { name: "Groceries", type: "expense", icon: "shopping-basket", color: "#10B981" },
  { name: "Bills & Utilities", type: "expense", icon: "zap", color: "#EAB308" },
  { name: "Shopping", type: "expense", icon: "shopping-bag", color: "#EC4899" },
  { name: "Entertainment", type: "expense", icon: "film", color: "#8B5CF6" },
  { name: "Health", type: "expense", icon: "heart-pulse", color: "#EF4444" },
  { name: "Transfer Fee", type: "expense", icon: "arrow-left-right", color: "#64748B" },
  { name: "Other", type: "expense", icon: "circle-ellipsis", color: "#64748B" },

  // Income categories
  { name: "Salary", type: "income", icon: "briefcase", color: "#16A34A" },
  { name: "Freelance", type: "income", icon: "laptop", color: "#0EA5E9" },
  { name: "Bonus", type: "income", icon: "gift", color: "#10B981" },
  { name: "Investment", type: "income", icon: "trending-up", color: "#6366F1" },
  { name: "Other", type: "income", icon: "circle-ellipsis", color: "#64748B" },
] as const;

/**
 * Idempotently seeds default English expense & income categories for a user.
 * Safe to run multiple times thanks to unique (user_id, name, type) + ON CONFLICT DO NOTHING.
 */
export async function seedDefaultCategoriesForUser(
  executor: DbExecutor,
  userId: string,
): Promise<void> {
  await executor
    .insert(categories)
    .values(
      DEFAULT_CATEGORIES.map((category) => ({
        userId,
        name: category.name,
        type: category.type,
        icon: category.icon,
        color: category.color,
        isDefault: true,
      })),
    )
    .onConflictDoNothing({
      target: [categories.userId, categories.name, categories.type],
    });
}
