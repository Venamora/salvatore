import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LoginCard } from "@/components/auth/login-card";
import { auth, isEmailAllowed } from "@/lib/auth/auth";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session?.user && isEmailAllowed(session.user.email)) {
    redirect("/");
  }

  const params = await searchParams;

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-4 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      {/* Subtle Ocean Blue ambient aura behind Liquid Glass login card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#007AFF]/16 blur-3xl dark:bg-[#0A84FF]/22"
      />
      <LoginCard initialError={params.error} />
    </main>
  );
}
