import { Router } from "express";
import PDFDocument from "pdfkit";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { authMiddleware, type AuthRequest } from "../middlewares/authMiddleware.js";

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

    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
      bufferPages: true,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="silver-bank-extrato.pdf"'
    );

    doc.pipe(res);

    // Cabeçalho
    doc
      .fontSize(24)
      .fillColor("#D4AF37")
      .text("SILVER BANK", { align: "center" });

    doc.moveDown();

    doc
      .fontSize(16)
      .fillColor("#000000")
      .text("Extrato Bancário", { align: "center" });

    doc.moveDown();

    // Dados da conta
    doc.fontSize(10).text(`Titular: ${account.user.name}`);
    doc.text(`Conta: ${account.accountNumber}`);
    doc.text(`Data de emissão: ${new Date().toLocaleDateString("pt-BR")}`);

    doc.moveDown();

    // Resumo financeiro
doc
  .fontSize(14)
  .fillColor("#D4AF37")
  .text("Resumo Financeiro");

doc.moveDown(0.5);

doc
  .fontSize(10)
  .fillColor("#000000")
  .text(`Total de entradas: ${formatBRL(totalIncome)}`);

doc.text(`Total de saídas: ${formatBRL(totalExpenses)}`);

doc.text(`Saldo atual: ${formatBRL(currentBalance)}`);

doc.moveDown();

doc
  .moveTo(50, doc.y)
  .lineTo(545, doc.y)
  .strokeColor("#D4AF37")
  .stroke();

doc.moveDown();

    doc
      .fontSize(12)
      .fillColor("#D4AF37")
      .text("Histórico de Transações");

    doc.moveDown();

    // Transações
    const typeLabels: Record<string, string> = {
  DEPOSIT: "Depósito",
  WITHDRAWAL: "Saque",
  PIX: "Pix",
  TRANSFER: "Transferência",
};

const statusLabels: Record<string, string> = {
  COMPLETED: "Concluída",
  PENDING: "Pendente",
  FAILED: "Falhou",
};

transactions.forEach((transaction) => {
  const direction =
    transaction.toAccountId === account.id ? "Entrada" : "Saída";

  const amount = formatBRL(Number(transaction.amount));

  const date = new Date(transaction.createdAt).toLocaleDateString(
    "pt-BR"
  );

  doc
    .fontSize(9)
    .fillColor("#000000")
    .text(
      `${date} | ${direction} | ${
        typeLabels[transaction.type] || transaction.type
      }`
    );

  doc
    .fontSize(8)
    .fillColor("#555555")
    .text(
      `Valor: ${amount} | Status: ${
        statusLabels[transaction.status] || transaction.status
      }`
    );

  if (transaction.description) {
    doc
      .fontSize(8)
      .fillColor("#777777")
      .text(`Descrição: ${transaction.description}`);
  }

  doc.moveDown(0.7);

  doc
    .moveTo(50, doc.y)
    .lineTo(545, doc.y)
    .strokeColor("#DDDDDD")
    .stroke();

  doc.moveDown(0.7);
});

    // Numeração das páginas
const pageRange = doc.bufferedPageRange();

for (
  let page = pageRange.start;
  page < pageRange.start + pageRange.count;
  page++
) {
  doc.switchToPage(page);

  doc
    .fontSize(8)
    .fillColor("#888888")
    .text(
      `Silver Bank | Página ${page + 1} de ${pageRange.count}`,
      50,
      780,
      {
        width: 495,
        align: "center",
      }
    );
}

doc.end();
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
