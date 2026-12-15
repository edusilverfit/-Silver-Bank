import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { prisma } from "../config/prisma.js";

export interface AuthRequest extends Request {
  userId?: string;
}

export async function authMiddleware(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Token de autenticação não informado.",
    });
  }

  const token = authorization.slice("Bearer ".length).trim();

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Token de autenticação não informado.",
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    console.error("JWT_SECRET não configurado.");
    return res.status(500).json({
      success: false,
      message: "Erro na configuração de autenticação.",
    });
  }

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],
      issuer: "silver-bank-api",
      audience: "silver-bank-users",
    }) as JwtPayload;

    if (typeof decoded.sub !== "string" || !decoded.sub) {
      return res.status(401).json({
        success: false,
        message: "Token de autenticação inválido.",
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { tokenVersion: true },
    });

    if (
      !user ||
      typeof decoded.tokenVersion !== "number" ||
      decoded.tokenVersion !== user.tokenVersion
    ) {
      return res.status(401).json({
        success: false,
        message: "Sessão inválida ou expirada. Faça login novamente.",
      });
    }

    req.userId = decoded.sub;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Token de autenticação inválido ou expirado.",
    });
  }
}

export default authMiddleware;
