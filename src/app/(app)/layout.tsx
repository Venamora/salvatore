import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, isEmailAllowed } from "@/lib/auth/auth";

export const dynamic = "force-dynamic";

export default async function AuthenticatedAppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user || !isEmailAllowed(session.user.email)) {
    redirect("/login");
  }

  return <>{children}</>;
}
