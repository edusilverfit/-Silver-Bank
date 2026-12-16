import { Router } from "express";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { authMiddleware, type AuthRequest } from "../middlewares/authMiddleware.js";
import { generateAccountStatementPdf } from "../services/accountStatementPdfService.js";

const router = Router();

router.get("/statement/pdf", authMiddleware, async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Usuário não autenticado.",
      });
    }

    const account = await prisma.account.findFirst({
      where: { userId: req.userId },
      select: {
        id: true,
        accountNumber: true,
        balance: true,
        user: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Conta bancária não encontrada.",
      });
    }

   const requestedType =
  typeof req.query.type === "string" ? req.query.type : undefined;

const allowedTypes = [
  "DEPOSIT",
  "WITHDRAWAL",
  "PIX",
  "TRANSFER",
] as const;

if (
  requestedType &&
  !allowedTypes.includes(requestedType as (typeof allowedTypes)[number])
) {
  return res.status(400).json({
    success: false,
    message: "Tipo de transação inválido.",
  });
}

const requestedStartDate =
  typeof req.query.startDate === "string"
    ? req.query.startDate
    : undefined;

const startDate = requestedStartDate
  ? new Date(requestedStartDate)
  : undefined;

if (startDate && Number.isNaN(startDate.getTime())) {
  return res.status(400).json({
    success: false,
    message: "Data inicial inválida.",
  });
}

const search =
  typeof req.query.search === "string"
    ? req.query.search.trim()
    : "";

const transactions = await prisma.transaction.findMany({
  where: {
    OR: [
      { fromAccountId: account.id },
      { toAccountId: account.id },
    ],

    ...(requestedType
      ? {
          type: requestedType as (typeof allowedTypes)[number],
        }
      : {}),

    ...(startDate
      ? {
          createdAt: {
            gte: startDate,
          },
        }
      : {}),

    ...(search
      ? {
          description: {
            contains: search,
            mode: "insensitive" as const,
          },
        }
      : {}),
  },
  orderBy: {
    createdAt: "desc",
  },
});

    const completedTransactions = transactions.filter(
  (transaction) => transaction.status === "COMPLETED"
);

const totalIncome = completedTransactions
  .filter((transaction) => transaction.toAccountId === account.id)
  .reduce(
    (total, transaction) => total + Number(transaction.amount),
    0
  );

const totalExpenses = completedTransactions
  .filter((transaction) => transaction.fromAccountId === account.id)
  .reduce(
    (total, transaction) => total + Number(transaction.amount),
    0
  );

const currentBalance = Number(account.balance);

const formatBRL = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

    generateAccountStatementPdf(res, account, transactions, {
      totalIncome,
      totalExpenses,
      currentBalance,
    });
  } catch (error) {
    console.error("Erro ao gerar extrato PDF:", error);

    if (res.headersSent) {
      return res.destroy(error instanceof Error ? error : undefined);
    }

    return res.status(500).json({
      success: false,
      message: "Erro ao gerar extrato bancário em PDF.",
    });
  }
});

router.get("/statement", authMiddleware, async (req: AuthRequest, res) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Usuário não autenticado.",
      });
    }

    // Busca a conta do cliente autenticado

    const requestedStartDate = req.query.startDate;

let startDate: Date | undefined;

if (typeof requestedStartDate === "string") {
  const parsedDate = new Date(requestedStartDate);

  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({
      success: false,
      message: "Data inicial inválida.",
    });
  }

  startDate = parsedDate;
}

    const account = await prisma.account.findFirst({
      where: {
        userId: req.userId,
      },
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Conta bancária não encontrada.",
      });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 10;
    const skip = (page - 1) * limit;

    // Busca as movimentações da conta
    const allowedTypes = [
  "DEPOSIT",
  "WITHDRAWAL",
  "PIX",
  "TRANSFER",
] as const;

const requestedType = req.query.type;

const transactionType =
  typeof requestedType === "string" &&
  allowedTypes.includes(requestedType as (typeof allowedTypes)[number])
    ? (requestedType as (typeof allowedTypes)[number])
    : undefined;

    const requestedSearch = req.query.search;

const search =
  typeof requestedSearch === "string"
    ? requestedSearch.trim()
    : "";

const typeLabels: Record<(typeof allowedTypes)[number], string> = {
  DEPOSIT: "Depósito",
  WITHDRAWAL: "Saque",
  PIX: "Pix",
  TRANSFER: "Transferência",
};

const matchingTypes = allowedTypes.filter((type) => {
  return (
    type.toLowerCase().includes(search.toLowerCase()) ||
    typeLabels[type].toLowerCase().includes(search.toLowerCase())
  );
});

    const where: Prisma.TransactionWhereInput = {
      OR: [
        { fromAccountId: account.id },
        { toAccountId: account.id },
      ],
      ...(transactionType ? { type: transactionType } : {}),
      ...(startDate
        ? {
            createdAt: {
              gte: startDate,
            },
          }
        : {}),
      ...(search
        ? {
            AND: [
              {
                OR: [
                  {
                    description: {
                      contains: search,
                      mode: "insensitive",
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

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
        select: {
          id: true,
          type: true,
          status: true,
          amount: true,
          description: true,
          createdAt: true,
          fromAccountId: true,
          toAccountId: true,
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Extrato bancário consultado com sucesso!",
      account: {
        accountNumber: account.accountNumber,
      },
      totalTransactions: transactions.length,
      transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    console.error("Erro ao consultar extrato:", error);

    return res.status(500).json({
      success: false,
      message: "Erro interno ao consultar extrato.",
    });
  }
});


// REALIZAR SAQUE

export default router;
