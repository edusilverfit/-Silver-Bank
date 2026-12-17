import { describe, expect, it } from "vitest";
import type { Transaction } from "../types/dashboard";
import {
  filterTransactionsByPeriod,
  filterTransactionsByType,
  formatCurrency,
  formatTransactionType,
  getPeriodStartDate,
  isPeriodFilter,
  isTransactionFilter,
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
