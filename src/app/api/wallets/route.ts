import { and, asc, eq } from "drizzle-orm";
import {
  apiError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api/response";
import { requireSession } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { users, wallets } from "@/lib/db/schema";
import { createWalletSchema } from "@/lib/validation/finance";

export async function GET(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const includeArchived = searchParams.get("includeArchived") === "true";

  const [userRow] = await db
    .select({ defaultWalletId: users.defaultWalletId })
    .from(users)
    .where(eq(users.id, auth.user.id))
    .limit(1);

  const walletRows = await db
    .select()
    .from(wallets)
    .where(
      includeArchived
        ? eq(wallets.userId, auth.user.id)
        : and(eq(wallets.userId, auth.user.id), eq(wallets.isArchived, false)),
    )
    .orderBy(asc(wallets.createdAt));

  return apiSuccess({
    wallets: walletRows,
    defaultWalletId: userRow?.defaultWalletId ?? null,
  });
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createWalletSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error);
  }

  const input = parsed.data;

  try {
    const result = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(wallets)
        .values({
          userId: auth.user.id,
          name: input.name,
          type: input.type,
          initialBalance: input.initialBalance,
          balance: input.initialBalance,
          colorPreset: input.colorPreset,
          icon: input.icon,
        })
        .returning();

      const [userRow] = await tx
        .select({ defaultWalletId: users.defaultWalletId })
        .from(users)
        .where(eq(users.id, auth.user.id))
        .limit(1);

      const shouldSetDefault =
        input.isDefault === true || !userRow?.defaultWalletId;

      let defaultWalletId = userRow?.defaultWalletId ?? null;
      if (shouldSetDefault) {
        await tx
          .update(users)
          .set({ defaultWalletId: created.id, updatedAt: new Date() })
          .where(eq(users.id, auth.user.id));
        defaultWalletId = created.id;
      }

      return { wallet: created, defaultWalletId };
    });

    return apiSuccess(result, 201);
  } catch (error) {
    console.error("POST /api/wallets failed:", error);
    return apiError("INTERNAL_ERROR", "Failed to create wallet.", 500);
  }
}
