import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  accounts,
  passkeys,
  sessions,
  users,
  verifications,
} from "@/lib/db/schema";
import { seedDefaultCategoriesForUser } from "@/lib/db/seed";

export function getAllowedEmails(): string[] {
  const raw = process.env.ALLOWED_EMAILS ?? "";
  return raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Fail-closed email whitelist check for personal/private access control.
 */
export function isEmailAllowed(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowed = getAllowedEmails();
  if (allowed.length === 0) return false;
  return allowed.includes(email.trim().toLowerCase());
}

function getAppOriginAndRpId(): {
  baseURL: string;
  origin: string;
  rpID: string;
} {
  const fallback = "http://localhost:3000";
  const raw =
    process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || fallback;

  try {
    const parsed = new URL(raw);
    return {
      baseURL: parsed.origin,
      origin: parsed.origin,
      rpID: parsed.hostname,
    };
  } catch {
    return {
      baseURL: fallback,
      origin: fallback,
      rpID: "localhost",
    };
  }
}

const { baseURL, origin, rpID } = getAppOriginAndRpId();

export const auth = betterAuth({
  appName: "Salvatore",
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
      passkey: passkeys,
    },
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (!isEmailAllowed(user.email)) {
            throw new APIError("FORBIDDEN", {
              message: "This email is not authorized to access Salvatore.",
            });
          }
          return { data: user };
        },
        after: async (user) => {
          await seedDefaultCategoriesForUser(db, user.id);
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const [existingUser] = await db
            .select({ email: users.email })
            .from(users)
            .where(eq(users.id, session.userId))
            .limit(1);

          if (!existingUser || !isEmailAllowed(existingUser.email)) {
            throw new APIError("FORBIDDEN", {
              message: "This email is not authorized to access Salvatore.",
            });
          }
          return { data: session };
        },
      },
    },
  },
  plugins: [
    passkey({
      rpID,
      rpName: "Salvatore",
      origin,
    }),
    nextCookies(),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;
