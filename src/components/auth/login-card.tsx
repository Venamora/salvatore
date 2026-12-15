"use client";

import { useState } from "react";
import { AlertCircle, Fingerprint, Loader2, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/auth-client";

interface LoginCardProps {
  initialError?: string | null;
}

function mapErrorCode(code: string | null | undefined): string | null {
  if (!code) return null;
  const normalized = code.toLowerCase();
  if (
    normalized.includes("forbidden") ||
    normalized.includes("unauthorized") ||
    normalized.includes("not_authorized") ||
    normalized.includes("unable_to_create_user")
  ) {
    return "This email is not authorized to access Salvatore.";
  }
  if (normalized.includes("access_denied")) {
    return "Sign-in was canceled.";
  }
  return "Unable to sign in. Please try again.";
}

export function LoginCard({ initialError }: LoginCardProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(() =>
    mapErrorCode(initialError),
  );
  const [loadingProvider, setLoadingProvider] = useState<
    "google" | "passkey" | null
  >(null);

  async function handleGoogleSignIn() {
    setErrorMessage(null);
    setLoadingProvider("google");

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
        errorCallbackURL: "/login?error=forbidden",
      });

      if (result?.error) {
        setErrorMessage(
          result.error.message || "Unable to start Google sign-in.",
        );
        setLoadingProvider(null);
      }
    } catch {
      setErrorMessage("Unable to connect to Google sign-in.");
      setLoadingProvider(null);
    }
  }

  async function handlePasskeySignIn() {
    setErrorMessage(null);
    setLoadingProvider("passkey");

    try {
      const result = await authClient.signIn.passkey();
      if (result?.error) {
        setErrorMessage(
          result.error.message ||
            "Passkey sign-in failed. Sign in with Google first to register Face ID.",
        );
        setLoadingProvider(null);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setErrorMessage(
        "Passkey authentication was canceled or is not registered on this device.",
      );
      setLoadingProvider(null);
    }
  }

  return (
    <div className="glass-hero w-full max-w-[380px] rounded-3xl p-6">
      <div className="flex flex-col items-center text-center">
        <div
          aria-hidden="true"
          className="glass-fab flex h-14 w-14 items-center justify-center rounded-2xl text-[24px] font-extrabold tracking-tight text-white"
        >
          S
        </div>

        <h1 className="mt-4 text-[24px] leading-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
          Salvatore
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Personal money tracker &amp; smart split-bill
        </p>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[var(--semantic-expense)]/25 bg-[var(--semantic-expense)]/10 px-3.5 py-3 text-[13px] font-medium text-[var(--semantic-expense)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3">
        <Button
          type="button"
          disabled={loadingProvider !== null}
          onClick={handleGoogleSignIn}
          className="h-12 w-full rounded-2xl bg-[var(--accent-primary)] text-[15px] font-semibold text-white shadow-sm hover:opacity-95"
        >
          {loadingProvider === "google" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={1.75} />
          ) : (
            <svg
              aria-hidden="true"
              className="mr-2 h-4 w-4"
              viewBox="0 0 24 24"
            >
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.74 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.85s2.59-5.85 5.76-5.85c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.2 14.69 3.3 12.17 3.3 7.1 3.3 3 7.4 3 12.58s4.1 9.28 9.17 9.28c5.29 0 8.8-3.72 8.8-8.96 0-.6-.06-1.06-.16-1.8z"
              />
            </svg>
          )}
          Continue with Google
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={loadingProvider !== null}
          onClick={handlePasskeySignIn}
          className="h-12 w-full rounded-2xl border-[var(--border-hairline)] bg-[var(--surface-card)] text-[15px] font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
        >
          {loadingProvider === "passkey" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={1.75} />
          ) : (
            <Fingerprint className="mr-2 h-4 w-4" strokeWidth={1.75} />
          )}
          Sign in with Passkey / Face ID
        </Button>
      </div>

      <p className="mt-5 flex items-center justify-center gap-1.5 text-[12px] font-medium text-[var(--text-tertiary)]">
        <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
        Private access · Whitelisted accounts only
      </p>
    </div>
  );
}
