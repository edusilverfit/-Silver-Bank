import { Router } from "express";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { authMiddleware, type AuthRequest } from "../middlewares/authMiddleware.js";
import { generateAccountStatementPdf } from "../services/accountStatementPdfService.js";
import {
  buildJsonStatementWhere,
  buildPdfStatementWhere,
  isStatementTransactionType,
} from "../services/accountStatementService.js";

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

    const transactionType =
      requestedType && isStatementTransactionType(requestedType)
        ? requestedType
        : undefined;

    if (requestedType && !transactionType) {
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

    const where = buildPdfStatementWhere(
      account.id,
      transactionType,
      startDate,
      search
    );

    const transactions = await prisma.transaction.findMany({
      where,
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

    generateAccountStatementPdf(res, account, transactions, {
      totalIncome,
      totalExpenses,
      currentBalance: Number(account.balance),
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

    const requestedType = req.query.type;
    const transactionType =
      typeof requestedType === "string" &&
      isStatementTransactionType(requestedType)
        ? requestedType
        : undefined;

    const requestedSearch = req.query.search;
    const search =
      typeof requestedSearch === "string"
        ? requestedSearch.trim()
        : "";

    const where: Prisma.TransactionWhereInput = buildJsonStatementWhere(
      account.id,
      transactionType,
      startDate,
      search
    );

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

export default router;
