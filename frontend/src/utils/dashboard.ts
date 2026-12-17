import type { Transaction } from "../types/dashboard";

export type TransactionFilter =
  | "ALL"
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "PIX"
  | "TRANSFER";

export type PeriodFilter = "TODAY" | "7_DAYS" | "30_DAYS" | "ALL";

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
