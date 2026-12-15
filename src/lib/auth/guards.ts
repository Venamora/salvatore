import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import type { NextResponse } from "next/server";
import { apiError } from "@/lib/api/response";
import { db } from "@/lib/db";
import { apiTokens, users } from "@/lib/db/schema";
import { auth, type AuthSession, isEmailAllowed } from "./auth";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  image?: string | null;
}

export type SessionGuardResult =
  | { ok: true; user: AuthSession["user"]; session: AuthSession["session"] }
  | { ok: false; response: NextResponse };

export type ApiTokenGuardResult =
  | { ok: true; user: AuthenticatedUser; tokenId: string }
  | { ok: false; response: NextResponse };

export type CronGuardResult =
  | { ok: true }
  | { ok: false; response: NextResponse };

export function hashApiToken(plaintextToken: string): string {
  return createHash("sha256").update(plaintextToken).digest("hex");
}

function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match?.[1]?.trim() || null;
}

/**
 * Validates the Better Auth session cookie and confirms the user email
 * remains on ALLOWED_EMAILS.
 */
export async function requireSession(
  request?: Request,
): Promise<SessionGuardResult> {
  const reqHeaders = request ? request.headers : await headers();
  const sessionData = await auth.api.getSession({ headers: reqHeaders });

  if (!sessionData?.user || !sessionData.session) {
    return {
      ok: false,
      response: apiError("UNAUTHORIZED", "Authentication required.", 401),
    };
  }

  if (!isEmailAllowed(sessionData.user.email)) {
    return {
      ok: false,
      response: apiError(
        "FORBIDDEN",
        "This email is not authorized to access Salvatore.",
        403,
      ),
    };
  }

  return {
    ok: true,
    user: sessionData.user,
    session: sessionData.session,
  };
}

/**
 * Validates a personal Bearer API token (used by iOS Shortcuts) against
 * SHA-256 token hashes in api_tokens and updates last_used_at.
 */
export async function requireApiToken(
  request: Request,
): Promise<ApiTokenGuardResult> {
  const bearer = extractBearerToken(request);
  if (!bearer) {
    return {
      ok: false,
      response: apiError("UNAUTHORIZED", "Missing Bearer API token.", 401),
    };
  }

  const tokenHash = hashApiToken(bearer);
  const [record] = await db
    .select({
      tokenId: apiTokens.id,
      userId: users.id,
      email: users.email,
      name: users.name,
      image: users.image,
    })
    .from(apiTokens)
    .innerJoin(users, eq(apiTokens.userId, users.id))
    .where(and(eq(apiTokens.tokenHash, tokenHash), isNull(apiTokens.revokedAt)))
    .limit(1);

  if (!record || !isEmailAllowed(record.email)) {
    return {
      ok: false,
      response: apiError("UNAUTHORIZED", "Invalid or revoked API token.", 401),
    };
  }

  await db
    .update(apiTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiTokens.id, record.tokenId));

  return {
    ok: true,
    tokenId: record.tokenId,
    user: {
      id: record.userId,
      email: record.email,
      name: record.name,
      image: record.image,
    },
  };
}

/**
 * Validates Vercel Cron requests against CRON_SECRET using timing-safe comparison.
 */
export function requireCronSecret(request: Request): CronGuardResult {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    return {
      ok: false,
      response: apiError("UNAUTHORIZED", "Cron secret is not configured.", 401),
    };
  }

  const provided = extractBearerToken(request);
  if (!provided) {
    return {
      ok: false,
      response: apiError("UNAUTHORIZED", "Missing cron authorization.", 401),
    };
  }

  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");

  if (
    expectedBuf.length !== providedBuf.length ||
    !timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return {
      ok: false,
      response: apiError("UNAUTHORIZED", "Invalid cron secret.", 401),
    };
  }

  return { ok: true };
}
