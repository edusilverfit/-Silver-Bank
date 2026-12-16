import type { Response } from "express";

import { prisma } from "../config/prisma.js";
import type { AuthRequest } from "../middlewares/authMiddleware.js";

export async function getCurrentUser(req: AuthRequest, res: Response) {
  if (!req.userId) {
    return res.status(401).json({
      success: false,
      message: "Usuário não autenticado.",
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Usuário não encontrado.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Dados do usuário encontrados!",
      user,
    });
  } catch (error) {
    console.error("Erro ao buscar usuário:", error);

    return res.status(500).json({
      success: false,
      message: "Erro ao buscar dados do usuário.",
    });
  }
}
