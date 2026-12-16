import { randomInt } from "node:crypto";
import type { Response } from "express";

import { prisma } from "../config/prisma.js";
import type { AuthRequest } from "../middlewares/authMiddleware.js";

const ACCOUNT_SELECT = {
  id: true,
  accountNumber: true,
  balance: true,
  createdAt: true,
} as const;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "P2002"
  );
}

export async function createAccount(req: AuthRequest, res: Response) {
  if (!req.userId) {
    return res.status(401).json({
      success: false,
      message: "Usuário não autenticado.",
    });
  }

  try {
    const existingAccount = await prisma.account.findFirst({
      where: { userId: req.userId },
      select: { id: true },
    });

    if (existingAccount) {
      return res.status(409).json({
        success: false,
        message: "Este usuário já possui uma conta bancária.",
      });
    }

    const accountNumber = randomInt(10_000_000, 100_000_000).toString();

    const account = await prisma.account.create({
      data: {
        accountNumber,
        userId: req.userId,
      },
      select: ACCOUNT_SELECT,
    });

    return res.status(201).json({
      success: true,
      message: "Conta bancária criada com sucesso!",
      account,
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({
        success: false,
        message: "Este usuário já possui uma conta bancária.",
      });
    }

    console.error("Erro ao criar conta:", error);

    return res.status(500).json({
      success: false,
      message: "Erro interno ao criar conta bancária.",
    });
  }
}

export async function getAccount(req: AuthRequest, res: Response) {
  if (!req.userId) {
    return res.status(401).json({
      success: false,
      message: "Usuário não autenticado.",
    });
  }

  try {
    const account = await prisma.account.findFirst({
      where: { userId: req.userId },
      select: ACCOUNT_SELECT,
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Nenhuma conta bancária encontrada.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Dados bancários encontrados!",
      account,
    });
  } catch (error) {
    console.error("Erro ao consultar conta:", error);

    return res.status(500).json({
      success: false,
      message: "Erro ao consultar dados bancários.",
    });
  }
}
