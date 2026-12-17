import { describe, expect, it } from "vitest";
import type { Transaction } from "../types/dashboard";
import {
  filterTransactionsByPeriod,
  filterTransactionsByType,
  formatCurrency,
  formatTransactionType,
  getFinancialSummary,
  getPeriodStartDate,
  isPeriodFilter,
  isTransactionFilter,
  searchTransactions,
} from "./dashboard";

describe("dashboard utilities", () => {
  describe("isTransactionFilter", () => {
    it.each(["ALL", "DEPOSIT", "WITHDRAWAL", "PIX", "TRANSFER"])(
      "accepts %s",
      (value) => {
        expect(isTransactionFilter(value)).toBe(true);
      },
    );

    it.each(["", "deposit", "UNKNOWN"])("rejects %s", (value) => {
      expect(isTransactionFilter(value)).toBe(false);
    });
  });

  describe("isPeriodFilter", () => {
    it.each(["TODAY", "7_DAYS", "30_DAYS", "ALL"])(
      "accepts %s",
      (value) => {
        expect(isPeriodFilter(value)).toBe(true);
      },
    );

    it.each(["", "YESTERDAY", "90_DAYS"])("rejects %s", (value) => {
      expect(isPeriodFilter(value)).toBe(false);
    });
  });

  describe("getPeriodStartDate", () => {
    const referenceDate = new Date(2026, 11, 16, 15, 30, 45, 500);

    it("returns undefined for the complete period", () => {
      expect(getPeriodStartDate("ALL", referenceDate)).toBeUndefined();
    });

    it("starts today at local midnight", () => {
      const expected = new Date(referenceDate);
      expected.setHours(0, 0, 0, 0);

      expect(getPeriodStartDate("TODAY", referenceDate)).toBe(
        expected.toISOString(),
      );
    });

    it.each([
      { period: "7_DAYS", days: 7 },
      { period: "30_DAYS", days: 30 },
    ] as const)("subtracts $days days for $period", ({ period, days }) => {
      const expected = new Date(referenceDate);
      expected.setDate(expected.getDate() - days);

      expect(getPeriodStartDate(period, referenceDate)).toBe(
        expected.toISOString(),
      );
    });
  });

  describe("formatCurrency", () => {
    it("formats values as Brazilian reais", () => {
      expect(formatCurrency("1234.56")).toBe(
        Number("1234.56").toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        }),
      );
    });
  });

  describe("formatTransactionType", () => {
    it.each([
      ["DEPOSIT", "Depósito"],
      ["WITHDRAWAL", "Saque"],
      ["TRANSFER", "Transferência"],
      ["PIX", "Pix"],
    ])("formats %s as %s", (type, expected) => {
      expect(formatTransactionType(type)).toBe(expected);
    });

    it("preserves unknown transaction types", () => {
      expect(formatTransactionType("REFUND")).toBe("REFUND");
    });
  });
});

describe("transaction filters", () => {
  const referenceDate = new Date(2026, 11, 16, 15, 30);
  const transactions = [
    { id: "1", type: "DEPOSIT", createdAt: new Date(2026, 11, 16, 10).toISOString() },
    { id: "2", type: "PIX", createdAt: new Date(2026, 11, 10, 10).toISOString() },
    { id: "3", type: "TRANSFER", createdAt: new Date(2026, 10, 1, 10).toISOString() },
  ] as Transaction[];

  it("filters transactions by type and preserves all for ALL", () => {
    expect(filterTransactionsByType(transactions, "PIX").map(({ id }) => id)).toEqual(["2"]);
    expect(filterTransactionsByType(transactions, "ALL")).toBe(transactions);
  });

  it("filters transactions from today using the reference date", () => {
    expect(filterTransactionsByPeriod(transactions, "TODAY", referenceDate).map(({ id }) => id)).toEqual(["1"]);
  });

  it("includes transactions within the previous seven days", () => {
    expect(filterTransactionsByPeriod(transactions, "7_DAYS", referenceDate).map(({ id }) => id)).toEqual(["1", "2"]);
  });

  it("returns all transactions when period is ALL", () => {
    expect(filterTransactionsByPeriod(transactions, "ALL", referenceDate)).toBe(transactions);
  });
});

describe("searchTransactions", () => {
  const transactions = [
    { id: "1", type: "PIX", description: "Pagamento de conta" },
    { id: "2", type: "DEPOSIT", description: "Salário mensal" },
    { id: "3", type: "TRANSFER", description: null },
  ] as Transaction[];

  it("searches descriptions without case sensitivity", () => {
    expect(searchTransactions(transactions, "SALÁRIO").map(({ id }) => id)).toEqual(["2"]);
  });

  it("searches translated transaction types", () => {
    expect(searchTransactions(transactions, "depósito").map(({ id }) => id)).toEqual(["2"]);
  });

  it("trims surrounding whitespace", () => {
    expect(searchTransactions(transactions, "  pagamento  ").map(({ id }) => id)).toEqual(["1"]);
  });

  it("returns the original list for an empty query", () => {
    expect(searchTransactions(transactions, "   ")).toBe(transactions);
  });

  it("handles transactions without descriptions", () => {
    expect(searchTransactions(transactions, "transferência").map(({ id }) => id)).toEqual(["3"]);
  });
});

describe("getFinancialSummary", () => {
  const accountId = "account-1";
  const transactions = [
    { amount: "125.50", status: "COMPLETED", toAccountId: accountId, fromAccountId: "account-2" },
    { amount: "40.25", status: "COMPLETED", toAccountId: "account-2", fromAccountId: accountId },
    { amount: "300.00", status: "PENDING", toAccountId: accountId, fromAccountId: "account-3" },
    { amount: "75.00", status: "COMPLETED", toAccountId: "account-3", fromAccountId: "account-4" },
  ] as Transaction[];

  it("sums completed incoming and outgoing transactions for the account", () => {
    expect(getFinancialSummary(transactions, accountId)).toEqual({
      income: 125.5,
      expenses: 40.25,
    });
  });

  it("returns zero totals when no account is selected", () => {
    expect(getFinancialSummary(transactions)).toEqual({
      income: 0,
      expenses: 0,
    });
    expect(getFinancialSummary(transactions, null)).toEqual({
      income: 0,
      expenses: 0,
    });
  });

  it("returns zero totals when there are no transactions", () => {
    expect(getFinancialSummary([], accountId)).toEqual({
      income: 0,
      expenses: 0,
    });
  });
});
