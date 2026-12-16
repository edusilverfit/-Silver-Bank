import { describe, expect, test } from "@jest/globals";
import {
  buildJsonStatementWhere,
  buildPdfStatementWhere,
  isStatementTransactionType,
} from "./accountStatementService.js";

describe("account statement filters", () => {
  const accountId = "account-123";
  const startDate = new Date("2026-01-01T00:00:00.000Z");

  test("validates supported transaction types", () => {
    expect(isStatementTransactionType("PIX")).toBe(true);
    expect(isStatementTransactionType("INVALID")).toBe(false);
  });

  test("shares account, type and date constraints in PDF filters", () => {
    expect(
      buildPdfStatementWhere(accountId, "PIX", startDate)
    ).toEqual({
      OR: [
        { fromAccountId: accountId },
        { toAccountId: accountId },
      ],
      type: "PIX",
      createdAt: { gte: startDate },
    });
  });

  test("keeps PDF search restricted to transaction description", () => {
    expect(buildPdfStatementWhere(accountId, undefined, undefined, " aluguel "))
      .toEqual({
        OR: [
          { fromAccountId: accountId },
          { toAccountId: accountId },
        ],
        description: {
          contains: " aluguel ",
          mode: "insensitive",
        },
      });
  });

  test("matches JSON search against description and localized type labels", () => {
    expect(buildJsonStatementWhere(accountId, undefined, undefined, "depósito"))
      .toEqual({
        OR: [
          { fromAccountId: accountId },
          { toAccountId: accountId },
        ],
        AND: [
          {
            OR: [
              {
                description: {
                  contains: "depósito",
                  mode: "insensitive",
                },
              },
              { type: { in: ["DEPOSIT"] } },
            ],
          },
        ],
      });
  });

  test("keeps JSON search behavior when no transaction type label matches", () => {
    expect(buildJsonStatementWhere(accountId, undefined, undefined, "aluguel"))
      .toEqual({
        OR: [
          { fromAccountId: accountId },
          { toAccountId: accountId },
        ],
        AND: [
          {
            OR: [
              {
                description: {
                  contains: "aluguel",
                  mode: "insensitive",
                },
              },
            ],
          },
        ],
      });
  });
});
