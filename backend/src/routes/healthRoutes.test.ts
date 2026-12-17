import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, jest, test } from "@jest/globals";
import { prisma } from "../prisma.js";
import healthRoutes from "./healthRoutes.js";

jest.mock("../prisma.js", () => ({
  prisma: {
    $queryRaw: jest.fn(),
  },
}));

describe("health routes", () => {
  const app = express();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  app.use("/", healthRoutes);

  test("retorna status online da API", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Silver Bank API funcionando!",
      status: "online",
    });
  });

  test("retorna ready quando o banco de dados responde", async () => {
    jest.mocked(prisma.$queryRaw).mockResolvedValue([{ result: 1 }] as never);

    const response = await request(app).get("/ready");

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      status: "ready",
      checks: {
        database: "online",
      },
    });
    expect(response.body.durationMs).toEqual(expect.any(Number));
  });

  test("retorna 503 sem expor detalhes quando o banco está indisponível", async () => {
    jest
      .mocked(prisma.$queryRaw)
      .mockRejectedValue(new Error("database credentials must remain private"));

    const response = await request(app).get("/ready");

    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      success: false,
      status: "not_ready",
      checks: {
        database: "offline",
      },
    });
    expect(JSON.stringify(response.body)).not.toContain("credentials");
    expect(response.body.durationMs).toEqual(expect.any(Number));
  });
});
