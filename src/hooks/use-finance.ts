"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiClientError, apiFetch } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { getJakartaMonthKey } from "@/lib/format";
import type {
  CreateTransactionInput,
  CreateWalletInput,
  UpdateTransactionInput,
  UpdateWalletInput,
} from "@/lib/validation/finance";

export interface WalletDto {
  id: string;
  userId: string;
  name: string;
  type: "bank" | "ewallet" | "cash" | "credit";
  initialBalance: number;
  balance: number;
  colorPreset: string;
  icon: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDto {
  id: string;
  userId: string;
  name: string;
  type: "expense" | "income";
  icon: string;
  color: string;
  isDefault: boolean;
}

export interface TransactionDto {
  id: string;
  userId: string;
  walletId: string;
  toWalletId: string | null;
  categoryId: string | null;
  type: "expense" | "income" | "transfer" | "receivable_settlement";
  cashAmount: number;
  transferFee: number;
  personalAmount: number;
  merchant: string;
  note: string | null;
  rawInput: string | null;
  occurredAt: string;
  createdAt: string;
  updatedAt: string;
  wallet: {
    id: string;
    name: string;
    type: "bank" | "ewallet" | "cash" | "credit";
    colorPreset: string;
    icon: string;
  } | null;
  toWallet: {
    id: string;
    name: string;
    type: "bank" | "ewallet" | "cash" | "credit";
    colorPreset: string;
    icon: string;
  } | null;
  category: {
    id: string;
    name: string;
    type: "expense" | "income";
    icon: string;
    color: string;
  } | null;
  isSplitBill: boolean;
}

export interface DashboardDto {
  month: string;
  netWorth: number;
  defaultWalletId: string | null;
  wallets: WalletDto[];
  cashflow: {
    income: number;
    personalSpend: number;
    netChange: number;
  };
  receivablesSummary: {
    totalOwed: number;
    contactCount: number;
  };
  recentTransactions: TransactionDto[];
}

export interface TransactionFilters {
  month?: string;
  walletId?: string;
  categoryId?: string;
  type?: "expense" | "income" | "transfer" | "receivable_settlement";
  search?: string;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

export function useDashboard(month?: string) {
  const targetMonth = month ?? getJakartaMonthKey();
  return useQuery({
    queryKey: queryKeys.dashboard(targetMonth),
    queryFn: () =>
      apiFetch<DashboardDto>(
        `/api/dashboard?month=${encodeURIComponent(targetMonth)}`,
      ),
  });
}

export function useWallets(includeArchived = false) {
  return useQuery({
    queryKey: [...queryKeys.wallets, { includeArchived }] as const,
    queryFn: () =>
      apiFetch<{ wallets: WalletDto[]; defaultWalletId: string | null }>(
        `/api/wallets${includeArchived ? "?includeArchived=true" : ""}`,
      ),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => apiFetch<{ categories: CategoryDto[] }>("/api/categories"),
    staleTime: 5 * 60_000,
  });
}

export function useTransactions(filters: TransactionFilters = {}) {
  const cleanFilters: Record<string, string> = {};
  if (filters.month) cleanFilters.month = filters.month;
  if (filters.walletId) cleanFilters.walletId = filters.walletId;
  if (filters.categoryId) cleanFilters.categoryId = filters.categoryId;
  if (filters.type) cleanFilters.type = filters.type;
  if (filters.search?.trim()) cleanFilters.search = filters.search.trim();

  const searchParams = new URLSearchParams(cleanFilters).toString();

  return useQuery({
    queryKey: queryKeys.transactions(cleanFilters),
    queryFn: () =>
      apiFetch<{ transactions: TransactionDto[] }>(
        `/api/transactions${searchParams ? `?${searchParams}` : ""}`,
      ),
  });
}

export function useCreateWallet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateWalletInput) =>
      apiFetch<{ wallet: WalletDto; defaultWalletId: string | null }>(
        "/api/wallets",
        {
          method: "POST",
          body: input,
        },
      ),
    onSuccess: () => {
      toast.success("Wallet created.");
      queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Could not create wallet."));
    },
  });
}

export function useUpdateWallet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateWalletInput }) =>
      apiFetch<{ wallet: WalletDto; defaultWalletId: string | null }>(
        `/api/wallets/${id}`,
        {
          method: "PATCH",
          body: data,
        },
      ),
    onSuccess: (_, variables) => {
      toast.success(
        variables.data.isArchived ? "Wallet archived." : "Wallet updated.",
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Could not update wallet."));
    },
  });
}

export function useDeleteWallet() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ deletedId: string; defaultWalletId: string | null }>(
        `/api/wallets/${id}`,
        { method: "DELETE" },
      ),
    onSuccess: () => {
      toast.success("Wallet deleted.");
      queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Could not delete wallet."));
    },
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateTransactionInput) =>
      apiFetch<{ transaction: TransactionDto }>("/api/transactions", {
        method: "POST",
        body: input,
      }),
    onSuccess: () => {
      toast.success("Transaction saved.");
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Could not save transaction."));
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTransactionInput }) =>
      apiFetch<{ transaction: TransactionDto }>(`/api/transactions/${id}`, {
        method: "PATCH",
        body: data,
      }),
    onSuccess: () => {
      toast.success("Transaction updated.");
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Could not update transaction."));
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ deletedId: string }>(`/api/transactions/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      toast.success("Transaction deleted.");
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.wallets });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["budgets"] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, "Could not delete transaction."));
    },
  });
}
