import type { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger.js";

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  const requestId = res.getHeader("X-Request-Id")?.toString() ?? "unknown";
  const errorDetails =
    error instanceof Error
      ? { name: error.name, message: error.message }
      : { name: "UnknownError", message: "Unknown error" };

  logger.error("http.unhandled_error", {
    requestId,
    error: errorDetails,
  });

  if (res.headersSent) {
    next(error);
    return;
  }

  res.status(500).json({
    success: false,
    message: "Erro interno do servidor.",
    requestId,
  });
}
