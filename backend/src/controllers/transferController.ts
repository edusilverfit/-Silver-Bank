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

export async function transfer(req: AuthRequest, res: Response) {
  let idempotencyContext: IdempotencyContext | null = null;

  try {
    const { destinationAccount, amount } = req.body;

    // Validar número da conta de destino
    if (
      typeof destinationAccount !== "string" ||
      !/^\d{8}$/.test(destinationAccount)
    ) {
      return res.status(400).json({
        success: false,
        message: "Número da conta de destino inválido.",
      });
    }

    // Validar valor da transferência
    if (
      typeof amount !== "string" ||
      !/^\d+(\.\d{1,2})?$/.test(amount) ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0 ||
      Number(amount) > 50000
    ) {
      return res.status(400).json({
        success: false,
        message: "Informe um valor válido. O limite é R$ 50.000,00.",
      });
    }

    idempotencyContext = createIdempotencyContext(req, req.userId!, "TRANSFER", { destinationAccount, amount });
    if (!idempotencyContext) {
      return res.status(400).json({ success: false, message: "Informe um cabeçalho Idempotency-Key válido." });
    }
    if (await replayIdempotentResponse(req.userId!, idempotencyContext, res)) return;

    let result;

    // Tentar novamente em caso de conflito de concorrência
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        result = await prisma.$transaction(
          async (tx) => {

            // Localizar conta de origem
            const originAccount = await tx.account.findFirst({
              where: {
                userId: req.userId,
              },
            });

            if (!originAccount) {
              throw new Error("ORIGIN_ACCOUNT_NOT_FOUND");
            }

            // Localizar conta de destino
            const targetAccount = await tx.account.findUnique({
              where: {
                accountNumber: destinationAccount,
              },
            });

            if (!targetAccount) {
              throw new Error("DESTINATION_ACCOUNT_NOT_FOUND");
            }

            // Impedir transferência para a própria conta
            if (originAccount.id === targetAccount.id) {
              throw new Error("SAME_ACCOUNT");
            }

            // Debitar conta de origem
            const debit = await tx.account.updateMany({
              where: {
                id: originAccount.id,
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

            if (debit.count === 0) {
              throw new Error("INSUFFICIENT_BALANCE");
            }

            // Creditar conta de destino
            await tx.account.update({
              where: {
                id: targetAccount.id,
              },
              data: {
                balance: {
                  increment: amount,
                },
              },
            });

            // Registrar transferência
            const transaction = await tx.transaction.create({
              data: {
                type: "TRANSFER",
                status: "COMPLETED",
                amount,
                description: "Transferência bancária",
                fromAccountId: originAccount.id,
                toAccountId: targetAccount.id,
              },
            });

            // Consultar saldo atualizado
            const updatedAccount = await tx.account.findUnique({
              where: {
                id: originAccount.id,
              },
            });

            if (!updatedAccount) {
              throw new Error("ORIGIN_ACCOUNT_NOT_FOUND");
            }

            const response = {
              success: true,
              message: "Transferência realizada com sucesso!",
              transfer: {
                transactionId: transaction.id,
                destinationAccount: targetAccount.accountNumber,
                amount,
                balance: updatedAccount.balance.toString(),
              },
            };

            await saveIdempotencyResponse(tx, req.userId!, idempotencyContext!, 200, response);

            return {
              transactionId: transaction.id,
              destinationAccount: targetAccount.accountNumber,
              balance: updatedAccount.balance,
              destinationUserId: targetAccount.userId,
              response,
            };
          },
          {
            isolationLevel: "Serializable",
          }
        );

        // Transferência concluída
        break;

      } catch (error) {
        const errorCode =
          typeof error === "object" &&
          error !== null &&
          "code" in error
            ? error.code
            : undefined;

        // Repetir somente em conflitos de concorrência
        if (errorCode === "P2034" && attempt < 2) {
          continue;
        }

        throw error;
      }
    }

    if (!result) {
      throw new Error("TRANSFER_FAILED");
    }

    // Criar notificações
    const formattedAmount = Number(amount).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

    await createNotification(
      req.userId!,
      "Transferência enviada",
      `Sua transferência de ${formattedAmount} para a conta ${result.destinationAccount} foi realizada com sucesso.`,
      NotificationType.TRANSFER
    ).catch((error) => {
      console.error("Erro ao criar notificação de transferência enviada:", error);
    });

    await createNotification(
      result.destinationUserId,
      "Transferência recebida",
      `Você recebeu uma transferência de ${formattedAmount}.`,
      NotificationType.TRANSFER
    ).catch((error) => {
      console.error("Erro ao criar notificação de transferência recebida:", error);
    });

    return res.status(200).json(result.response);

  } catch (error) {
    if (idempotencyContext && req.userId) {
      try {
        if (await replayIdempotentResponse(req.userId, idempotencyContext, res)) return;
      } catch (replayError) {
        console.error("Erro ao recuperar resposta idempotente:", replayError);
      }
    }
    console.error("Erro ao realizar transferência:", error);

    if (error instanceof Error) {
      const errors: Record<
        string,
        { status: number; message: string }
      > = {
        ORIGIN_ACCOUNT_NOT_FOUND: {
          status: 404,
          message: "Conta de origem não encontrada.",
        },
        DESTINATION_ACCOUNT_NOT_FOUND: {
          status: 404,
          message: "Conta de destino não encontrada.",
        },
        SAME_ACCOUNT: {
          status: 400,
          message: "Não é possível transferir para sua própria conta.",
        },
        INSUFFICIENT_BALANCE: {
          status: 409,
          message: "Saldo insuficiente para realizar a transferência.",
        },
      };

      const knownError = errors[error.message];

      if (knownError) {
        return res.status(knownError.status).json({
          success: false,
          message: knownError.message,
        });
      }
    }

    return res.status(500).json({
      success: false,
      message: "Erro interno ao realizar transferência.",
    });
  }
}
