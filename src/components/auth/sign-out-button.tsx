"use client";

import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSignOut() {
    setIsPending(true);
    try {
      await authClient.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={isPending}
      onClick={handleSignOut}
      className="h-11 rounded-2xl border-[var(--border-hairline)] bg-[var(--surface-card)] px-4 text-[14px] font-semibold text-[var(--text-primary)]"
    >
      {isPending ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={1.75} />
      ) : (
        <LogOut className="mr-2 h-4 w-4" strokeWidth={1.75} />
      )}
      Sign Out
    </Button>
  );
}
