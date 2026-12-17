import { asc, eq } from "drizzle-orm";
import { apiSuccess } from "@/lib/api/response";
import { requireSession } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { seedDefaultCategoriesForUser } from "@/lib/db/seed";

export async function GET(request: Request) {
  const auth = await requireSession(request);
  if (!auth.ok) return auth.response;

  let rows = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, auth.user.id))
    .orderBy(asc(categories.type), asc(categories.name));

  if (rows.length === 0) {
    await seedDefaultCategoriesForUser(db, auth.user.id);
    rows = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, auth.user.id))
      .orderBy(asc(categories.type), asc(categories.name));
  }

  return apiSuccess({ categories: rows });
}
