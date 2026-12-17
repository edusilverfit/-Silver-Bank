import { useState } from "react";
import { apiRequest } from "../services/api";
import type { Pagination, Transaction } from "../types/dashboard";
import { getPeriodStartDate, type PeriodFilter, type TransactionFilter } from "../utils/dashboard";

interface LoadTransactionsOptions {
  page?: number;
  filter?: TransactionFilter;
  period?: PeriodFilter;
  search?: string;
}

interface UseDashboardTransactionsResult {
  transactions: Transaction[];
  pagination: Pagination;
  transactionsLoading: boolean;
  transactionsError: string;
  loadTransactions: (options?: LoadTransactionsOptions) => Promise<void>;
}

const INITIAL_PAGINATION: Pagination = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Não foi possível carregar o extrato.";
}

export function useDashboardTransactions(): UseDashboardTransactionsResult {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState<Pagination>(INITIAL_PAGINATION);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [transactionsError, setTransactionsError] = useState("");

  async function loadTransactions({
    page = 1,
    filter = "ALL",
    period = "ALL",
    search = "",
  }: LoadTransactionsOptions = {}): Promise<void> {
    setTransactionsLoading(true);
    setTransactionsError("");

    try {
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão não encontrada. Faça login novamente.");
      }

      const params = new URLSearchParams({ page: String(page) });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (filter !== "ALL") {
        params.set("type", filter);
      }

      const startDate = getPeriodStartDate(period);

      if (startDate) {
        params.set("startDate", startDate);
      }

      const result = await apiRequest(
        `/accounts/statement?${params.toString()}`,
        {},
        token,
      );

      setTransactions(result.transactions);
      setPagination(result.pagination);
    } catch (error) {
      const message = getErrorMessage(error);
      setTransactionsError(message);
      throw error;
    } finally {
      setTransactionsLoading(false);
    }
  }

  return {
    transactions,
    pagination,
    transactionsLoading,
    transactionsError,
    loadTransactions,
  };
}
