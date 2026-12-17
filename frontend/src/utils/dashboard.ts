import type { Transaction } from "../types/dashboard";

export type TransactionFilter =
  | "ALL"
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "PIX"
  | "TRANSFER";

export type PeriodFilter = "TODAY" | "7_DAYS" | "30_DAYS" | "ALL";

export interface FinancialSummary {
  income: number;
  expenses: number;
}

export function isTransactionFilter(value: string): value is TransactionFilter {
  return (
    value === "ALL" ||
    value === "DEPOSIT" ||
    value === "WITHDRAWAL" ||
    value === "PIX" ||
    value === "TRANSFER"
  );
}

export function isPeriodFilter(value: string): value is PeriodFilter {
  return (
    value === "TODAY" ||
    value === "7_DAYS" ||
    value === "30_DAYS" ||
    value === "ALL"
  );
}

export function getPeriodStartDate(
  period: PeriodFilter,
  referenceDate = new Date(),
): string | undefined {
  if (period === "ALL") {
    return undefined;
  }

  const startDate = new Date(referenceDate);

  if (period === "TODAY") {
    startDate.setHours(0, 0, 0, 0);
  } else {
    const days = period === "7_DAYS" ? 7 : 30;
    startDate.setDate(startDate.getDate() - days);
  }

  return startDate.toISOString();
}

export function formatCurrency(value: string): string {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function formatTransactionType(type: string): string {
  const types: Record<string, string> = {
    DEPOSIT: "Depósito",
    WITHDRAWAL: "Saque",
    TRANSFER: "Transferência",
    PIX: "Pix",
  };

  return types[type] || type;
}

export function filterTransactionsByType(
  transactions: Transaction[],
  filter: TransactionFilter,
): Transaction[] {
  if (filter === "ALL") {
    return transactions;
  }

  return transactions.filter((transaction) => transaction.type === filter);
}

export function filterTransactionsByPeriod(
  transactions: Transaction[],
  period: PeriodFilter,
  referenceDate = new Date(),
): Transaction[] {
  if (period === "ALL") {
    return transactions;
  }

  return transactions.filter((transaction) => {
    const transactionDate = new Date(transaction.createdAt);

    if (period === "TODAY") {
      return (
        transactionDate.getDate() === referenceDate.getDate() &&
        transactionDate.getMonth() === referenceDate.getMonth() &&
        transactionDate.getFullYear() === referenceDate.getFullYear()
      );
    }

    const days = period === "7_DAYS" ? 7 : 30;
    const startDate = new Date(referenceDate);
    startDate.setDate(startDate.getDate() - days);

    return transactionDate >= startDate;
  });
}

export function searchTransactions(
  transactions: Transaction[],
  query: string,
): Transaction[] {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return transactions;
  }

  return transactions.filter((transaction) => {
    const description = transaction.description || "";
    const type = formatTransactionType(transaction.type);

    return (
      description.toLowerCase().includes(normalizedQuery) ||
      type.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function getFinancialSummary(
  transactions: Transaction[],
  accountId?: string | null,
): FinancialSummary {
  if (!accountId) {
    return { income: 0, expenses: 0 };
  }

  return transactions.reduce<FinancialSummary>(
    (summary, transaction) => {
      if (transaction.status !== "COMPLETED") {
        return summary;
      }

      const amount = Number(transaction.amount);

      if (transaction.toAccountId === accountId) {
        summary.income += amount;
      }

      if (transaction.fromAccountId === accountId) {
        summary.expenses += amount;
      }

      return summary;
    },
    { income: 0, expenses: 0 },
  );
}
