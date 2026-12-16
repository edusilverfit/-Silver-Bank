import { Router } from "express";
import { createAccount, getAccount } from "../controllers/accountController.js";
import { deposit, withdraw, sendPix, transfer } from "../controllers/accountTransactionController.js";
import accountStatementRoutes from "./accountStatementRoutes.js";
import { prisma } from "../config/prisma.js";
import { authMiddleware, AuthRequest } from "../middlewares/authMiddleware.js";
import { NotificationType } from "../../generated/prisma/client.js";
import { createNotification } from "../services/notificationService.js";



const router = Router();

// Gerenciamento da conta bancária
router.post("/", authMiddleware, createAccount);
router.get("/", authMiddleware, getAccount);
router.use(accountStatementRoutes);

// REALIZAR DEPÓSITO
router.post("/deposit", authMiddleware, deposit);

// REALIZAR SAQUE
router.post("/withdraw", authMiddleware, withdraw);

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
router.post("/pix", authMiddleware, sendPix);

// Transferência entre contas
router.post("/transfer", authMiddleware, transfer);

export default router;