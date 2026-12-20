"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useApiTokens,
  useCreateApiToken,
  useRevokeApiToken,
} from "@/hooks/use-ai-and-tokens";
import { formatJakartaDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ShortcutsSetupCard() {
  const tokensQuery = useApiTokens();
  const createToken = useCreateApiToken();
  const revokeToken = useRevokeApiToken();

  const [tokenName, setTokenName] = useState("");
  const [newlyCreatedToken, setNewlyCreatedToken] = useState<string | null>(
    null,
  );
  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const tokens = tokensQuery.data?.tokens ?? [];
  const endpointUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/shortcuts/quick-add`
      : `${process.env.NEXT_PUBLIC_APP_URL ?? "https://your-app.vercel.app"}/api/shortcuts/quick-add`;

  async function handleCreateToken(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = tokenName.trim();
    if (!cleaned) return;

    const result = await createToken.mutateAsync(cleaned);
    setNewlyCreatedToken(result.plaintextToken);
    setCopiedToken(false);
    setTokenName("");
  }

  async function copyToClipboard(value: string, type: "token" | "url") {
    try {
      await navigator.clipboard.writeText(value);
      if (type === "token") {
        setCopiedToken(true);
        setTimeout(() => setCopiedToken(false), 2000);
      } else {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2000);
      }
      toast.success(type === "token" ? "Token copied!" : "Endpoint URL copied!");
    } catch {
      toast.error("Unable to copy to clipboard.");
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-[var(--border-hairline)] bg-[var(--surface-card)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            <Smartphone className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </span>
          <div>
            <p className="text-[14px] font-semibold text-[var(--text-primary)]">
              iOS Shortcuts Quick Add
            </p>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Log expenses from Action Button or Lock Screen
            </p>
          </div>
        </div>
      </div>

      {/* Create New Token Form */}
      <form onSubmit={handleCreateToken} className="flex gap-2">
        <Input
          value={tokenName}
          onChange={(e) => setTokenName(e.target.value)}
          placeholder="e.g. iPhone Action Button"
          maxLength={48}
          className="h-10 flex-1 rounded-[12px] bg-[var(--bg-canvas)]/70 px-3 text-[13px]"
        />
        <Button
          type="submit"
          disabled={createToken.isPending || !tokenName.trim()}
          className="h-10 shrink-0 rounded-[12px] bg-[var(--accent-primary)] px-3.5 text-[13px] font-semibold text-white hover:opacity-95"
        >
          {createToken.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
          ) : (
            <>
              <Plus className="mr-1 h-4 w-4" strokeWidth={2} />
              Generate
            </>
          )}
        </Button>
      </form>

      {/* One-time Plaintext Token Display */}
      {newlyCreatedToken ? (
        <div className="rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3.5">
          <p className="text-[12px] font-semibold text-[var(--accent-primary)]">
            Copy your token now — it will not be shown again:
          </p>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded-xl bg-[var(--surface-card)] px-3 py-2 text-[12px] font-semibold text-[var(--text-primary)]">
              {newlyCreatedToken}
            </code>
            <Button
              type="button"
              size="sm"
              onClick={() => copyToClipboard(newlyCreatedToken, "token")}
              className="h-9 shrink-0 rounded-xl bg-[var(--accent-primary)] px-3 text-[12px] font-semibold text-white"
            >
              {copiedToken ? (
                <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </Button>
          </div>
          <button
            type="button"
            onClick={() => setNewlyCreatedToken(null)}
            className="mt-2 text-[11px] font-semibold text-[var(--text-secondary)] underline"
          >
            I&apos;ve saved it — hide token
          </button>
        </div>
      ) : null}

      {/* Active Tokens List */}
      {tokensQuery.isLoading ? (
        <div className="h-10 w-full animate-pulse rounded-xl bg-[var(--surface-subtle)]" />
      ) : tokens.length > 0 ? (
        <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50">
          {tokens.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-2 px-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <KeyRound
                  className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                  strokeWidth={1.75}
                />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                    {t.name}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Created {formatJakartaDate(t.createdAt)} ·{" "}
                    {t.lastUsedAt
                      ? `Last used ${formatJakartaDate(t.lastUsedAt)}`
                      : "Never used"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={revokeToken.isPending}
                onClick={() => revokeToken.mutate(t.id)}
                aria-label={`Revoke ${t.name}`}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[var(--semantic-expense)] transition-colors hover:bg-[var(--semantic-expense)]/10"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[12px] text-[var(--text-tertiary)]">
          No active API tokens yet.
        </p>
      )}

      {/* Collapsible 4-Step Apple Shortcuts Setup Guide */}
      <div className="border-t border-[var(--border-hairline)] pt-2">
        <button
          type="button"
          onClick={() => setShowGuide((prev) => !prev)}
          aria-expanded={showGuide}
          className="flex w-full items-center justify-between py-1 text-[13px] font-semibold text-[var(--accent-primary)]"
        >
          <span>4-step Apple Shortcuts setup guide</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform",
              showGuide ? "rotate-180" : "",
            )}
            strokeWidth={2}
          />
        </button>

        {showGuide ? (
          <div className="mt-2 space-y-2.5 rounded-2xl bg-[var(--bg-canvas)]/70 p-3 text-[12px] leading-[18px] text-[var(--text-secondary)]">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-card)] px-2.5 py-2">
              <code className="truncate text-[11px] font-medium text-[var(--text-primary)]">
                {endpointUrl}
              </code>
              <button
                type="button"
                onClick={() => copyToClipboard(endpointUrl, "url")}
                aria-label="Copy Shortcuts endpoint URL"
                className="shrink-0 text-[var(--accent-primary)]"
              >
                {copiedUrl ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                ) : (
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
              </button>
            </div>

            <ol className="list-decimal space-y-1.5 pl-4">
              <li>
                Open Apple <strong>Shortcuts</strong> → tap <strong>+</strong> →
                add <strong>Ask for Input</strong> (Text, prompt:{" "}
                <em>&ldquo;What did you spend?&rdquo;</em>).
              </li>
              <li>
                Add <strong>Get Contents of URL</strong> → paste the endpoint
                above, set Method to <strong>POST</strong>.
              </li>
              <li>
                Add Header{" "}
                <code className="rounded bg-[var(--surface-card)] px-1 py-0.5 text-[11px] text-[var(--text-primary)]">
                  Authorization: Bearer &lt;your-token&gt;
                </code>{" "}
                and JSON Body fields:{" "}
                <code className="rounded bg-[var(--surface-card)] px-1 py-0.5 text-[11px] text-[var(--text-primary)]">
                  text = Provided Input
                </code>
                ,{" "}
                <code className="rounded bg-[var(--surface-card)] px-1 py-0.5 text-[11px] text-[var(--text-primary)]">
                  autoSave = true
                </code>
                .
              </li>
              <li>
                Add <strong>Get Dictionary Value</strong> for{" "}
                <code className="rounded bg-[var(--surface-card)] px-1 py-0.5 text-[11px] text-[var(--text-primary)]">
                  data.summaryText
                </code>{" "}
                → pass to <strong>Show Notification</strong>, then bind the
                shortcut to your Action Button or Lock Screen!
              </li>
            </ol>
          </div>
        ) : null}
      </div>
    </div>
  );
}
