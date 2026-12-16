import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware.js";
import {
  getOrCreateVirtualCards,
  blockVirtualCard,
  unblockVirtualCard,
} from "../services/virtualCardService.js";
import { getAuthenticatedUserId } from "../utils/authenticatedUser.js";

// Consultar cartões virtuais
export async function getVirtualCard(req: AuthRequest, res: Response) {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  try {
    const cards = await getOrCreateVirtualCards(userId);
    const card = cards.find((item) => item.modality === "DEBIT");

    return res.status(200).json({ card, cards });
  } catch (error) {
    console.error("Erro ao consultar cartões virtuais:", error);

    return res.status(500).json({
      message: "Erro ao consultar cartões virtuais.",
    });
  }
}

// Bloquear cartão de débito
export async function blockCard(req: AuthRequest, res: Response) {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  try {
    const card = await blockVirtualCard(userId);

    return res.status(200).json({
      message: "Cartão virtual bloqueado com sucesso.",
      card,
    });
  } catch (error) {
    console.error("Erro ao bloquear cartão virtual:", error);

    return res.status(500).json({
      message: "Erro ao bloquear cartão virtual.",
    });
  }
}

// Desbloquear cartão de débito
export async function unblockCard(req: AuthRequest, res: Response) {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  try {
    const card = await unblockVirtualCard(userId);

    return res.status(200).json({
      message: "Cartão virtual desbloqueado com sucesso.",
      card,
    });
  } catch (error) {
    console.error("Erro ao desbloquear cartão virtual:", error);

    return res.status(500).json({
      message: "Erro ao desbloquear cartão virtual.",
    });
  }
}
