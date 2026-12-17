import { and, desc, eq, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { createApiTokenSchema } from "@/lib/ai/schemas";
import {
  apiError,
  apiSuccess,
  apiValidationError,
} from "@/lib/api/response";
import { hashApiToken, requireSession } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { apiTokens } from "@/lib/db/schema";

export async function GET(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const rows = await db
    .select({
      id: apiTokens.id,
      name: apiTokens.name,
      lastUsedAt: apiTokens.lastUsedAt,
      createdAt: apiTokens.createdAt,
    })
    .from(apiTokens)
    .where(and(eq(apiTokens.userId, auth.user.id), isNull(apiTokens.revokedAt)))
    .orderBy(desc(apiTokens.createdAt));

  return apiSuccess({ tokens: rows });
}

export async function POST(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = createApiTokenSchema.safeParse(body);
  if (!parsed.success) {
    return apiValidationError(parsed.error);
  }

  const plaintextToken = `salv_${nanoid(36)}`;
  const tokenHash = hashApiToken(plaintextToken);

  try {
    const [created] = await db
      .insert(apiTokens)
      .values({
        userId: auth.user.id,
        name: parsed.data.name,
        tokenHash,
      })
      .returning({
        id: apiTokens.id,
        name: apiTokens.name,
        lastUsedAt: apiTokens.lastUsedAt,
        createdAt: apiTokens.createdAt,
      });

    return apiSuccess(
      {
        token: created,
        plaintextToken,
      },
      201,
    );
  } catch (error) {
    console.error("POST /api/api-tokens failed:", error);
    return apiError("INTERNAL_ERROR", "Failed to create API token.", 500);
  }
}
