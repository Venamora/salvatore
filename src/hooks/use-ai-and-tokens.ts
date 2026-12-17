"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { ParseTextResult } from "@/lib/ai/schemas";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";

export interface ApiTokenDto {
  id: string;
  name: string;
  lastUsedAt: string | null;
  createdAt: string;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

export function useParseTransactionText() {
  return useMutation({
    mutationFn: (text: string) =>
      apiFetch<ParseTextResult>("/api/ai/parse-text", {
        method: "POST",
        body: { text },
      }),
  });
}

export function useApiTokens() {
  return useQuery({
    queryKey: queryKeys.apiTokens,
    queryFn: () => apiFetch<{ tokens: ApiTokenDto[] }>("/api/api-tokens"),
  });
}

export function useCreateApiToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) =>
      apiFetch<{ token: ApiTokenDto; plaintextToken: string }>(
        "/api/api-tokens",
        {
          method: "POST",
          body: { name },
        },
      ),
    onSuccess: () => {
      toast.success("API token generated. Copy it now — it won't be shown again.");
      queryClient.invalidateQueries({ queryKey: queryKeys.apiTokens });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Could not create API token."));
    },
  });
}

export function useRevokeApiToken() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ revokedId: string }>(`/api/api-tokens/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      toast.success("API token revoked.");
      queryClient.invalidateQueries({ queryKey: queryKeys.apiTokens });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Could not revoke API token."));
    },
  });
}
