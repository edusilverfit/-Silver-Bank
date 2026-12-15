import { describe, expect, test } from "@jest/globals";
import { calculateFinancialSummary } from "./financialSummary.js";

describe("calculateFinancialSummary", () => {
  test("soma entradas e saídas concluídas da conta", () => {
    const transactions = [
      { amount: "100.50", status: "COMPLETED", fromAccountId: null, toAccountId: "account-1" },
      { amount: 25, status: "COMPLETED", fromAccountId: "account-1", toAccountId: null },
      { amount: 10, status: "PENDING", fromAccountId: null, toAccountId: "account-1" },
      { amount: 200, status: "COMPLETED", fromAccountId: "account-2", toAccountId: "account-1" },
      { amount: 5, status: "COMPLETED", fromAccountId: "account-1", toAccountId: "account-2" },
    ];

    expect(calculateFinancialSummary(transactions, "account-1", 70)).toEqual({
      totalIncome: 300.5,
      totalExpenses: 30,
      currentBalance: 70,
    });
  });

  test("retorna totais zerados quando não há transações", () => {
    expect(calculateFinancialSummary([], "account-1", 0)).toEqual({
      totalIncome: 0,
      totalExpenses: 0,
      currentBalance: 0,
    });
  });

  test("ignora transações de outras contas", () => {
    const transactions = [
      { amount: 90, status: "COMPLETED", fromAccountId: "account-2", toAccountId: null },
      { amount: 40, status: "COMPLETED", fromAccountId: null, toAccountId: "account-2" },
    ];

    expect(calculateFinancialSummary(transactions, "account-1", 150)).toEqual({
      totalIncome: 0,
      totalExpenses: 0,
      currentBalance: 150,
    });
  });
});
