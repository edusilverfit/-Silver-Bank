import type { Response } from "express";
import { NotificationType } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import type { AuthRequest } from "../middlewares/authMiddleware.js";
import {
  createIdempotencyContext,
  replayIdempotentResponse,
  saveIdempotencyResponse,
  type IdempotencyContext,
} from "../utils/idempotency.js";
import { createNotification } from "../services/notificationService.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { validateDeposit } from "../utils/deposit.js";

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
