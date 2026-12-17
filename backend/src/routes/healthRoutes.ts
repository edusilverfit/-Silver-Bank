import { Router } from "express";
import { prisma } from "../prisma.js";
import { logger } from "../utils/logger.js";

const router = Router();

router.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Silver Bank API funcionando!",
    status: "online",
  });
});

router.get("/ready", async (_req, res) => {
  const startedAt = process.hrtime.bigint();

  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      status: "ready",
      checks: {
        database: "online",
      },
      durationMs: Number(
        (Number(process.hrtime.bigint() - startedAt) / 1_000_000).toFixed(2),
      ),
    });
  } catch (error) {
    logger.warn("health.readiness_failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });

    res.status(503).json({
      success: false,
      status: "not_ready",
      checks: {
        database: "offline",
      },
      durationMs: Number(
        (Number(process.hrtime.bigint() - startedAt) / 1_000_000).toFixed(2),
      ),
    });
  }
});

export default router;
