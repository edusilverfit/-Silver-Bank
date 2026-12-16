import { Router } from "express";
import { createAccount, getAccount } from "../controllers/accountController.js";
import accountStatementRoutes from "./accountStatementRoutes.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import { authMiddleware, AuthRequest } from "../middlewares/authMiddleware.js";
import { validateDeposit } from "../utils/deposit.js";
import { validateWithdraw } from "../utils/withdraw.js";
import { validateTransfer } from "../utils/transfer.js";
import { validatePix } from "../utils/pix.js";
import { NotificationType } from "../../generated/prisma/client.js";
import { createNotification } from "../services/notificationService.js";
import {
  createIdempotencyContext,
  replayIdempotentResponse,
  saveIdempotencyResponse,
  type IdempotencyContext,
} from "../utils/idempotency.js";



const router = Router();

// Gerenciamento da conta bancária
router.post("/", authMiddleware, createAccount);
router.get("/", authMiddleware, getAccount);
router.use(accountStatementRoutes);

// REALIZAR DEPÓSITO
router.post("/deposit", authMiddleware, async (req: AuthRequest, res) => {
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
});

// CONSULTAR EXTRATO BANCÁRIO
router.post("/withdraw", authMiddleware, async (req: AuthRequest, res) => {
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
});

// Cadastrar chave Pix
router.post("/pix-keys", authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { type, key } = req.body;

    const allowedTypes = ["CPF", "EMAIL", "PHONE"];

    if (!type || !allowedTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Tipo de chave Pix inválido.",
      });
    }

    if (typeof key !== "string" || !key.trim()) {
      return res.status(400).json({
        success: false,
        message: "Informe uma chave Pix válida.",
      });
    }

    const normalizedKey =
      type === "EMAIL"
        ? key.trim().toLowerCase()
        : key.replace(/\D/g, "");

    if (type === "EMAIL" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedKey)) {
      return res.status(400).json({
        success: false,
        message: "E-mail inválido.",
      });
    }

    if (type === "CPF" && !/^\d{11}$/.test(normalizedKey)) {
      return res.status(400).json({
        success: false,
        message: "O CPF deve conter 11 dígitos.",
      });
    }

    if (type === "PHONE" && !/^\d{10,13}$/.test(normalizedKey)) {
      return res.status(400).json({
        success: false,
        message: "Telefone inválido.",
      });
    }

    const account = await prisma.account.findFirst({
      where: { userId: req.userId },
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Conta bancária não encontrada.",
      });
    }

    const existingKey = await prisma.pixKey.findUnique({
      where: { key: normalizedKey },
    });

    if (existingKey) {
      return res.status(409).json({
        success: false,
        message: "Essa chave Pix já está cadastrada.",
      });
    }

    const pixKey = await prisma.pixKey.create({
      data: {
        type,
        key: normalizedKey,
        accountId: account.id,
      },
    });

    // Criar notificação de cadastro de chave Pix
try {
  await createNotification(
    req.userId!,
    "Chave Pix cadastrada",
    `Sua chave Pix do tipo ${type} foi cadastrada com sucesso.`,
    NotificationType.PIX_KEY
  );
} catch (notificationError) {
  console.error(
    "Erro ao criar notificação de cadastro de chave Pix:",
    notificationError
  );
}

    return res.status(201).json({
      success: true,
      message: "Chave Pix cadastrada com sucesso!",
      pixKey: {
        id: pixKey.id,
        type: pixKey.type,
        key: pixKey.key,
        createdAt: pixKey.createdAt,
      },
    });
  } catch (error) {
    console.error("Erro ao cadastrar chave Pix:", error);

    return res.status(500).json({
      success: false,
      message: "Erro interno ao cadastrar chave Pix.",
    });
  }
});


// Listar chaves Pix da conta
router.get("/pix-keys", authMiddleware, async (req: AuthRequest, res) => {
  try {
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

    const pixKeys = await prisma.pixKey.findMany({
      where: {
        accountId: account.id,
      },
      select: {
        id: true,
        type: true,
        key: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      message: "Chaves Pix encontradas!",
      pixKeys,
    });
  } catch (error) {
    console.error("Erro ao consultar chaves Pix:", error);

    return res.status(500).json({
      success: false,
      message: "Erro interno ao consultar chaves Pix.",
    });
  }
});


// Excluir chave Pix
router.delete(
  "/pix-keys/:id",
  authMiddleware,
  async (req: AuthRequest, res) => {
    try {
    const id = req.params.id;

    if (typeof id !== "string" || !id.trim()) {
      return res.status(400).json({
        success: false,
        message: "Identificador da chave Pix inválido.",
      });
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

      const pixKey = await prisma.pixKey.findFirst({
        where: {
          id,
          accountId: account.id,
        },
      });

      if (!pixKey) {
        return res.status(404).json({
          success: false,
          message: "Chave Pix não encontrada.",
        });
      }

      await prisma.pixKey.delete({
        where: {
          id: pixKey.id,
        },
      });

      // Criar notificação de exclusão de chave Pix
try {
  await createNotification(
    req.userId!,
    "Chave Pix excluída",
    `Sua chave Pix do tipo ${pixKey.type} foi excluída com sucesso.`,
    NotificationType.PIX_KEY
  );
} catch (notificationError) {
  console.error(
    "Erro ao criar notificação de exclusão de chave Pix:",
    notificationError
  );
}

      return res.status(200).json({
        success: true,
        message: "Chave Pix excluída com sucesso!",
      });
    } catch (error) {
      console.error("Erro ao excluir chave Pix:", error);

      return res.status(500).json({
        success: false,
        message: "Erro interno ao excluir chave Pix.",
      });
    }
  }
);

// Enviar dinheiro via Pix
router.post("/pix", authMiddleware, async (req: AuthRequest, res) => {
  let idempotencyContext: IdempotencyContext | null = null;

  try {
    const { key, amount } = req.body;

    // Validar chave Pix
    if (typeof key !== "string" || !key.trim()) {
      return res.status(400).json({
        success: false,
        message: "Informe a chave Pix do destinatário.",
      });
    }

    // Validar valor
    if (
      typeof amount !== "string" ||
      !/^\d+(\.\d{1,2})?$/.test(amount) ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Informe um valor válido.",
      });
    }

    idempotencyContext = createIdempotencyContext(req, req.userId!, "PIX", { key: key.trim(), amount });
    if (!idempotencyContext) {
      return res.status(400).json({ success: false, message: "Informe um cabeçalho Idempotency-Key válido." });
    }
    if (await replayIdempotentResponse(req.userId!, idempotencyContext, res)) return;

    let result;

    // Repetir somente quando o PostgreSQL detectar conflito serializável.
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

      // Localizar chave Pix do destinatário
      const pixKey = await tx.pixKey.findUnique({
        where: {
          key: key.trim(),
        },
        include: {
          account: true,
        },
      });

      if (!pixKey) {
        throw new Error("PIX_KEY_NOT_FOUND");
      }

      const destinationAccount = pixKey.account;

      // Impedir transferência para a própria conta
      if (originAccount.id === destinationAccount.id) {
        throw new Error("SAME_ACCOUNT");
      }

      // Validar valor e saldo disponível
      if (
        !validatePix(
        Number(amount),
        Number(originAccount.balance),
        originAccount.id,
        destinationAccount.id
  )
) {
  throw new Error("INSUFFICIENT_BALANCE");
}

      // Debitar o valor da conta de origem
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

      // Creditar a conta de destino
      await tx.account.update({
        where: {
          id: destinationAccount.id,
        },
        data: {
          balance: {
            increment: amount,
          },
        },
      });

      // Registrar a transação no extrato
      const transaction = await tx.transaction.create({
        data: {
          type: "PIX",
          status: "COMPLETED",
          amount,
          description: "Transferência via Pix",
          fromAccountId: originAccount.id,
          toAccountId: destinationAccount.id,
        },
      });

      // Consultar saldo atualizado
      const updatedAccount = await tx.account.findUnique({
        where: {
          id: originAccount.id,
        },
      });

      const response = {
        success: true,
        message: "Pix realizado com sucesso!",
        pix: {
          transactionId: transaction.id,
          destinationAccount: destinationAccount.accountNumber,
          amount,
          balance: updatedAccount!.balance.toString(),
        },
      };

      await saveIdempotencyResponse(tx, req.userId!, idempotencyContext!, 200, response);

      return {
        transactionId: transaction.id,
        balance: updatedAccount!.balance,
        destinationAccount: destinationAccount.accountNumber,
        destinationUserId: destinationAccount.userId,
        response,
      };
          },
          {
            isolationLevel: "Serializable",
          }
        );
        break;
      } catch (error) {
        const errorCode =
          typeof error === "object" &&
          error !== null &&
          "code" in error
            ? error.code
            : undefined;

        if (errorCode === "P2034" && attempt < 2) {
          continue;
        }

        throw error;
      }
    }

    if (!result) {
      throw new Error("PIX_FAILED");
    }

    // Criar notificações do Pix
    const formattedAmount = Number(amount).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

    await createNotification(
      req.userId!,
      "Pix enviado",
      `Seu Pix de ${formattedAmount} foi enviado com sucesso para a conta ${result.destinationAccount}.`,
      NotificationType.PIX
    ).catch((error) => {
      console.error("Erro ao criar notificação de Pix enviado:", error);
    });

    await createNotification(
      result.destinationUserId,
      "Pix recebido",
      `Você recebeu um Pix de ${formattedAmount}.`,
      NotificationType.PIX
    ).catch((error) => {
      console.error("Erro ao criar notificação de Pix recebido:", error);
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
    console.error("Erro ao realizar Pix:", error);

    if (error instanceof Error) {
      const errors: Record<string, { status: number; message: string }> = {
        ORIGIN_ACCOUNT_NOT_FOUND: {
          status: 404,
          message: "Conta de origem não encontrada.",
        },
        PIX_KEY_NOT_FOUND: {
          status: 404,
          message: "Chave Pix não encontrada.",
        },
        SAME_ACCOUNT: {
          status: 400,
          message: "Não é possível enviar Pix para sua própria conta.",
        },
        INSUFFICIENT_BALANCE: {
          status: 409,
          message: "Saldo insuficiente para realizar o Pix.",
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
      message: "Erro interno ao realizar Pix.",
    });
  }
});


// Transferência entre contas
router.post("/transfer", authMiddleware, async (req: AuthRequest, res) => {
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
});

export default router;