import { and, asc, eq } from "drizzle-orm";
import { getAIService } from "@/lib/ai/ai-service";
import { mapAiErrorToResponse } from "@/lib/ai/errors";
import { parseTextRequestSchema } from "@/lib/ai/schemas";
import { apiSuccess, apiValidationError } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { categories, users, wallets } from "@/lib/db/schema";
import { getJakartaNowIso } from "@/lib/format";

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = parseTextRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error);
  }

  const [[userRow], activeWallets, userCategories] = await Promise.all([
    db
      .select({ defaultWalletId: users.defaultWalletId })
      .from(users)
      .where(eq(users.id, auth.user.id))
      .limit(1),
    db
      .select({
        id: wallets.id,
        name: wallets.name,
        type: wallets.type,
      })
      .from(wallets)
      .where(
        and(eq(wallets.userId, auth.user.id), eq(wallets.isArchived, false)),
      )
      .orderBy(asc(wallets.createdAt)),
    db
      .select({
        id: categories.id,
        name: categories.name,
        type: categories.type,
      })
      .from(categories)
      .where(eq(categories.userId, auth.user.id))
      .orderBy(asc(categories.name)),
  ]);

  try {
    const result = await getAIService().parseTransactionText({
      text: parsed.data.text,
      nowIsoWib: getJakartaNowIso(),
      wallets: activeWallets,
      defaultWalletId: userRow?.defaultWalletId ?? null,
      categories: userCategories,
    });

    return apiSuccess(result);
  } catch (error) {
    return mapAiErrorToResponse(error);
  }
}
