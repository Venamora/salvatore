import { count, eq } from "drizzle-orm";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { auth } from "@/lib/auth/auth";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export default async function AuthenticatedHomePlaceholderPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const [categoryStats] = await db
    .select({ total: count() })
    .from(categories)
    .where(eq(categories.userId, session.user.id));

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-[460px] flex-col gap-5 px-4 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(116px+env(safe-area-inset-bottom))]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 left-1/2 -z-10 h-44 w-72 -translate-x-1/2 rounded-full bg-[#007AFF]/15 blur-3xl dark:bg-[#0A84FF]/22"
      />

      <header className="flex items-center justify-between">
        <div>
          <p className="text-[13px] font-medium text-[var(--text-secondary)]">
            Phase 2 · Auth Verified
          </p>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            Salvatore
          </h1>
        </div>
        <SignOutButton />
      </header>

      <section className="glass-hero rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-[var(--text-secondary)]">
            Signed-in Session
          </span>
          <Badge className="rounded-full bg-[var(--accent-primary-soft)] text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]">
            <ShieldCheck className="mr-1 h-3 w-3" strokeWidth={1.75} />
            Whitelisted
          </Badge>
        </div>

        <p className="mt-2 text-[20px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
          {session.user.name}
        </p>
        <p className="mt-0.5 text-[14px] text-[var(--text-secondary)]">
          {session.user.email}
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[var(--surface-card)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--text-primary)]">
          <CheckCircle2
            className="h-4 w-4 text-[var(--semantic-income)]"
            strokeWidth={1.75}
          />
          <span className="tabular-nums">
            {categoryStats?.total ?? 0} default categories seeded in Neon
          </span>
        </div>
      </section>
    </main>
  );
}
