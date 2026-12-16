import type { Response } from "express";

export interface KnownHttpError {
  status: number;
  message: string;
}

export function sendKnownError(
  res: Response,
  error: unknown,
  errors: Record<string, KnownHttpError>
): boolean {
  if (!(error instanceof Error)) return false;

  const knownError = errors[error.message];
  if (!knownError) return false;

  res.status(knownError.status).json({
    success: false,
    message: knownError.message,
  });

  return true;
}
