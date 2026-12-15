import { createHash } from "node:crypto";
import type { Request, Response } from "express";
import type { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";

export interface IdempotencyContext {
  key: string;
  fingerprint: string;
}

export function createIdempotencyContext(
  req: Request,
  userId: string,
  operation: string,
  payload: Record<string, string>
): IdempotencyContext | null {
  const key = req.header("Idempotency-Key")?.trim();

  if (!key || !/^[A-Za-z0-9._:-]{8,128}$/.test(key)) {
    return null;
  }

  const fingerprint = createHash("sha256")
    .update(JSON.stringify({ userId, operation, payload }))
    .digest("hex");

  return { key, fingerprint };
}

export async function replayIdempotentResponse(
  userId: string,
  context: IdempotencyContext,
  res: Response
): Promise<boolean> {
  const record = await prisma.idempotencyRecord.findUnique({
    where: {
      userId_key: {
        userId,
        key: context.key,
      },
    },
  });

  if (!record) {
    return false;
  }

  if (record.fingerprint !== context.fingerprint) {
    res.status(409).json({
      success: false,
      message: "Esta chave de idempotência já foi utilizada em outra operação.",
    });
    return true;
  }

  res.status(record.statusCode).json(record.response);
  return true;
}

export async function saveIdempotencyResponse(
  tx: Prisma.TransactionClient,
  userId: string,
  context: IdempotencyContext,
  statusCode: number,
  response: Record<string, unknown>
): Promise<void> {
  await tx.idempotencyRecord.create({
    data: {
      userId,
      key: context.key,
      fingerprint: context.fingerprint,
      statusCode,
      response: JSON.parse(JSON.stringify(response)) as Prisma.InputJsonValue,
    },
  });
}
