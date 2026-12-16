import type { Response } from "express";
import type { AuthRequest } from "../middlewares/authMiddleware.js";

export function getAuthenticatedUserId(
  req: Pick<AuthRequest, "userId">,
  res: Response
): string | null {
  const userId = req.userId;

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });
    return null;
  }

  return userId;
}
