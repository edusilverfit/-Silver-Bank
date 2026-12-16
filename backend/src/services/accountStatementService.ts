import type { Prisma } from "../../generated/prisma/client.js";

export const allowedStatementTypes = [
  "DEPOSIT",
  "WITHDRAWAL",
  "PIX",
  "TRANSFER",
] as const;

export type StatementTransactionType =
  (typeof allowedStatementTypes)[number];

const typeLabels: Record<StatementTransactionType, string> = {
  DEPOSIT: "Depósito",
  WITHDRAWAL: "Saque",
  PIX: "Pix",
  TRANSFER: "Transferência",
};

export function isStatementTransactionType(
  value: string
): value is StatementTransactionType {
  return allowedStatementTypes.includes(
    value as StatementTransactionType
  );
}

function buildBaseStatementWhere(
  accountId: string,
  type?: StatementTransactionType,
  startDate?: Date
): Prisma.TransactionWhereInput {
  return {
    OR: [
      { fromAccountId: accountId },
      { toAccountId: accountId },
    ],
    ...(type ? { type } : {}),
    ...(startDate
      ? {
          createdAt: {
            gte: startDate,
          },
        }
      : {}),
  };
}

export function buildPdfStatementWhere(
  accountId: string,
  type?: StatementTransactionType,
  startDate?: Date,
  search = ""
): Prisma.TransactionWhereInput {
  return {
    ...buildBaseStatementWhere(accountId, type, startDate),
    ...(search
      ? {
          description: {
            contains: search,
            mode: "insensitive" as const,
          },
        }
      : {}),
  };
}

export function buildJsonStatementWhere(
  accountId: string,
  type?: StatementTransactionType,
  startDate?: Date,
  search = ""
): Prisma.TransactionWhereInput {
  const normalizedSearch = search.toLowerCase();

  const matchingTypes = allowedStatementTypes.filter((transactionType) => {
    return (
      transactionType.toLowerCase().includes(normalizedSearch) ||
      typeLabels[transactionType].toLowerCase().includes(normalizedSearch)
    );
  });

  return {
    ...buildBaseStatementWhere(accountId, type, startDate),
    ...(search
      ? {
          AND: [
            {
              OR: [
                {
                  description: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
                ...(matchingTypes.length > 0
                  ? [{ type: { in: matchingTypes } }]
                  : []),
              ],
            },
          ],
        }
      : {}),
  };
}
