import type { Response } from "express";
import type { Prisma } from "../../generated/prisma/client.js";
import { NotificationType } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import type { AuthRequest } from "../middlewares/authMiddleware.js";
import { validateDeposit } from "../utils/deposit.js";
import { validateWithdraw } from "../utils/withdraw.js";
import {
  createIdempotencyContext,
  replayIdempotentResponse,
  saveIdempotencyResponse,
  type IdempotencyContext,
} from "../utils/idempotency.js";
import { createNotification } from "../services/notificationService.js";

export async function deposit(req: AuthRequest, res: Response) {
  let idempotencyContext: IdempotencyContext | null = null;

  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Usuário não autenticado.",
      });
    }

    const { amount } = req.body;

    // Valida o valor recebido
    if (
  typeof amount !== "string" ||
  !/^\d+(\.\d{1,2})?$/.test(amount) ||
  !validateDeposit(Number(amount))
) {
  return res.status(400).json({
    success: false,
    message: "Informe um valor válido para o depósito.",
  });
}

    idempotencyContext = createIdempotencyContext(req, req.userId, "DEPOSIT", { amount });
    if (!idempotencyContext) {
      return res.status(400).json({ success: false, message: "Informe um cabeçalho Idempotency-Key válido." });
    }
    if (await replayIdempotentResponse(req.userId, idempotencyContext, res)) return;

    // Executa as operações em uma transação do banco
    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {

      // Busca a conta do cliente
      const account = await tx.account.findFirst({
        where: {
          userId: req.userId,
        },
      });

      if (!account) {
        throw new Error("ACCOUNT_NOT_FOUND");
      }

      // Atualiza o saldo
      const updatedAccount = await tx.account.update({
        where: {
          id: account.id,
        },
        data: {
          balance: {
            increment: amount,
          },
        },
      });

      // Registra o depósito
      const transaction = await tx.transaction.create({
        data: {
          type: "DEPOSIT",
          status: "COMPLETED",
          amount,
          description: "Depósito em conta",
          toAccountId: account.id,
        },
      });

      const response = {
        success: true,
        message: "Depósito realizado com sucesso!",
        deposit: {
          amount: transaction.amount,
          transactionId: transaction.id,
        },
        account: {
          accountNumber: updatedAccount.accountNumber,
          balance: updatedAccount.balance.toString(),
        },
      };

      await saveIdempotencyResponse(tx, req.userId!, idempotencyContext!, 201, response);

      return { account: updatedAccount, transaction, response };
    });

    // Criar notificação de depósito
try {
  const formattedAmount = Number(result.transaction.amount).toLocaleString(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
    }
  );

  await createNotification(
    req.userId!,
    "Depósito realizado",
    `Seu depósito de ${formattedAmount} foi realizado com sucesso.`,
    NotificationType.DEPOSIT
  );
} catch (notificationError) {
  console.error("Erro ao criar notificação de depósito:", notificationError);
}

    return res.status(201).json(result.response);

  } catch (error) {
    if (idempotencyContext && req.userId) {
      try {
        if (await replayIdempotentResponse(req.userId, idempotencyContext, res)) return;
      } catch (replayError) {
        console.error("Erro ao recuperar resposta idempotente:", replayError);
      }
    }
    if (error instanceof Error && error.message === "ACCOUNT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Conta bancária não encontrada.",
      });
    }

    console.error("Erro ao realizar depósito:", error);

    return res.status(500).json({
      success: false,
      message: "Erro interno ao realizar depósito.",
    });
  }
}

export async function withdraw(req: AuthRequest, res: Response) {
  let idempotencyContext: IdempotencyContext | null = null;

  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Usuário não autenticado.",
      });
    }

    const { amount } = req.body;

    // Valida o valor solicitado
    if (
  typeof amount !== "string" ||
  !/^\d+(\.\d{1,2})?$/.test(amount) ||
  !Number.isFinite(Number(amount)) ||
  Number(amount) <= 0
) {
  return res.status(400).json({
    success: false,
    message: "Informe um valor válido para o saque.",
  });
}

    idempotencyContext = createIdempotencyContext(req, req.userId, "WITHDRAWAL", { amount });
    if (!idempotencyContext) {
      return res.status(400).json({ success: false, message: "Informe um cabeçalho Idempotency-Key válido." });
    }
    if (await replayIdempotentResponse(req.userId, idempotencyContext, res)) return;

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {

      // Busca a conta do usuário
      const account = await tx.account.findFirst({
        where: {
          userId: req.userId,
        },
      });

      if (!account) {
        throw new Error("ACCOUNT_NOT_FOUND");
      }

      if (!validateWithdraw(Number(amount), Number(account.balance))) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      // Verifica e atualiza o saldo atomicamente
      const withdrawal = await tx.account.updateMany({
        where: {
          id: account.id,
          balance: {
            gte: amount,
          },
        },
        data: {
          balance: {
            decrement: amount,
          },
        },
      });

      if (withdrawal.count === 0) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      // Busca o saldo atualizado
      const updatedAccount = await tx.account.findUnique({
        where: {
          id: account.id,
        },
      });

      // Registra o saque
      const transaction = await tx.transaction.create({
        data: {
          type: "WITHDRAWAL",
          status: "COMPLETED",
          amount,
          description: "Saque em conta",
          fromAccountId: account.id,
        },
      });

      const response = {
        success: true,
        message: "Saque realizado com sucesso!",
        withdrawal: {
          amount: transaction.amount,
          transactionId: transaction.id,
        },
        account: {
          accountNumber: updatedAccount!.accountNumber,
          balance: updatedAccount!.balance.toString(),
        },
      };

      await saveIdempotencyResponse(tx, req.userId!, idempotencyContext!, 201, response);

      return { account: updatedAccount!, transaction, response };
    });

    // Criar notificação de saque
try {
  const formattedAmount = Number(result.transaction.amount).toLocaleString(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
    }
  );

  await createNotification(
    req.userId!,
    "Saque realizado",
    `Seu saque de ${formattedAmount} foi realizado com sucesso.`,
    NotificationType.WITHDRAWAL
  );
} catch (notificationError) {
  console.error("Erro ao criar notificação de saque:", notificationError);
}

    return res.status(201).json(result.response);

  } catch (error) {
    if (idempotencyContext && req.userId) {
      try {
        if (await replayIdempotentResponse(req.userId, idempotencyContext, res)) return;
      } catch (replayError) {
        console.error("Erro ao recuperar resposta idempotente:", replayError);
      }
    }
    if (error instanceof Error) {
      if (error.message === "ACCOUNT_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Conta bancária não encontrada.",
        });
      }

      if (error.message === "INSUFFICIENT_BALANCE") {
        return res.status(409).json({
          success: false,
          message: "Saldo insuficiente para realizar o saque.",
        });
      }
    }

    console.error("Erro ao realizar saque:", error);

    return res.status(500).json({
      success: false,
      message: "Erro interno ao realizar saque.",
    });
  }
}
