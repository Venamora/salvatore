"use client";

import { useState } from "react";
import { AlertCircle, ArrowRight, Loader2, Sparkles, Wallet } from "lucide-react";
import { AiPreviewCard } from "@/components/quick-add/ai-preview-card";
import { Button } from "@/components/ui/button";
import { useParseTransactionText } from "@/hooks/use-ai-and-tokens";
import { useWallets } from "@/hooks/use-finance";
import { useQuickAddSheet } from "@/hooks/use-quick-add-sheet";
import type { ParseTextResult } from "@/lib/ai/schemas";
import { ApiClientError } from "@/lib/api/client";

interface AiQuickTabProps {
  onSuccess: () => void;
}

export function AiQuickTab({ onSuccess }: AiQuickTabProps) {
  const walletsQuery = useWallets(false);
  const parseMutation = useParseTransactionText();
  const { switchToManualWithText } = useQuickAddSheet();

  const [text, setText] = useState("");
  const [parsedState, setParsedState] = useState<{
    nonce: number;
    rawInput: string;
    result: ParseTextResult;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeWallets = walletsQuery.data?.wallets ?? [];

  if (walletsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] py-10 text-[13px] text-[var(--text-secondary)]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={1.75} />
        Loading wallets...
      </div>
    );
  }

  if (activeWallets.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-5 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
          <Wallet className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <p className="mt-3 text-[15px] font-bold text-[var(--text-primary)]">
          Create a wallet first
        </p>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Add at least one wallet on Home before using AI Quick Add.
        </p>
      </div>
    );
  }

  async function handleParse(e?: React.FormEvent) {
    e?.preventDefault();
    const cleaned = text.trim();
    if (!cleaned || parseMutation.isPending) return;

    setErrorMessage(null);

    try {
      const result = await parseMutation.mutateAsync(cleaned);
      setParsedState({
        nonce: Date.now(),
        rawInput: cleaned,
        result,
      });
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "AI parsing failed. You can continue in Manual mode.";
      setErrorMessage(message);
    }
  }

  if (parsedState) {
    return (
      <AiPreviewCard
        key={parsedState.nonce}
        result={parsedState.result}
        rawInput={parsedState.rawInput}
        onReset={() => {
          setParsedState(null);
          setErrorMessage(null);
        }}
        onSaved={() => {
          setText("");
          setParsedState(null);
          setErrorMessage(null);
          onSuccess();
        }}
      />
    );
  }

  return (
    <form onSubmit={handleParse} className="flex flex-col gap-3">
      {/* Minimal clean AI input — placeholder text only */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-3.5 focus-within:border-[var(--accent-primary)]">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              void handleParse();
            }
          }}
          rows={3}
          maxLength={500}
          placeholder="e.g. 28 rb kopi kenangan tadi jam 2..."
          aria-label="Describe your transaction"
          className="w-full resize-none bg-transparent text-[15px] leading-[22px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-tertiary)]"
        />
      </div>

      {/* Shimmer loading state */}
      {parseMutation.isPending ? (
        <div className="space-y-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--accent-primary)]">
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
            Parsing with Gemini...
          </div>
          <div className="h-5 w-44 animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
          <div className="h-7 w-32 animate-pulse rounded-lg bg-[var(--surface-subtle)]" />
          <div className="flex gap-2">
            <div className="h-6 w-20 animate-pulse rounded-full bg-[var(--surface-subtle)]" />
            <div className="h-6 w-24 animate-pulse rounded-full bg-[var(--surface-subtle)]" />
          </div>
        </div>
      ) : null}

      {/* Friendly error banner + 1-tap Continue in Manual fallback */}
      {errorMessage ? (
        <div
          role="alert"
          className="flex flex-col gap-2.5 rounded-2xl border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning)]/10 p-3.5"
        >
          <div className="flex items-start gap-2 text-[13px] font-medium text-[var(--text-primary)]">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--semantic-warning)]"
              strokeWidth={1.75}
            />
            <span>{errorMessage}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => switchToManualWithText(text)}
            className="h-10 w-full rounded-xl border-[var(--border-hairline)] bg-[var(--surface-card)] text-[13px] font-semibold text-[var(--text-primary)]"
          >
            Continue in Manual
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" strokeWidth={2} />
          </Button>
        </div>
      ) : null}

      <Button
        type="submit"
        disabled={parseMutation.isPending || !text.trim()}
        className="h-12 w-full rounded-2xl bg-[var(--accent-primary)] text-[15px] font-semibold text-white hover:opacity-95"
      >
        {parseMutation.isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" strokeWidth={2} />
        ) : (
          <Sparkles className="mr-2 h-4 w-4" strokeWidth={1.75} />
        )}
        Parse
      </Button>
    </form>
  );
}
