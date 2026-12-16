import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware.js";
import { getSecurityActivities } from "../services/securityActivityService.js";
import { getAuthenticatedUserId } from "../utils/authenticatedUser.js";

export async function listSecurityActivities(
  req: AuthRequest,
  res: Response
) {
  const userId = getAuthenticatedUserId(req, res);
  if (!userId) return;

  try {
    const activities = await getSecurityActivities(userId);

    return res.status(200).json({
      activities,
    });
  } catch (error) {
    console.error("Erro ao buscar atividades de segurança:", error);

    return res.status(500).json({
      message: "Erro ao consultar o histórico de segurança.",
    });
  }
}
