import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import type { AuthRequest } from "./authMiddleware.js";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";
jest.doMock("../config/prisma.js", () => ({
  prisma: {
    user: {
      findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    },
  },
}));

const { prisma } = require("../config/prisma.js");
const { default: authMiddleware } = require("./authMiddleware.js");
const mockedPrisma = prisma as {
  user: {
    findUnique: jest.Mock<(...args: unknown[]) => Promise<unknown>>;
  };
};

const originalSecret = process.env.JWT_SECRET;
const secret = "silver-bank-test-secret";

function createApp() {
  const app = express();
  app.get("/private", authMiddleware, (req: AuthRequest, res) => {
    res.status(200).json({ userId: req.userId });
  });
  return app;
}

function createToken(payload: Record<string, unknown> = { sub: "user-123", tokenVersion: 0 }) {
  return jwt.sign(payload, secret, {
    algorithm: "HS256",
    issuer: "silver-bank-api",
    audience: "silver-bank-users",
  });
}

describe("authMiddleware", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = secret;
    mockedPrisma.user.findUnique.mockResolvedValue({ tokenVersion: 0 });
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
    jest.restoreAllMocks();
  });

  test("rejeita requisição sem cabeçalho de autorização", async () => {
    const response = await request(createApp()).get("/private");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: "Token de autenticação não informado.",
    });
  });

  test("rejeita bearer sem token", async () => {
    const response = await request(createApp())
      .get("/private")
      .set("Authorization", "Bearer ");

    expect(response.status).toBe(401);
  });

  test("rejeita token inválido", async () => {
    const response = await request(createApp())
      .get("/private")
      .set("Authorization", "Bearer token-invalido");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Token de autenticação inválido ou expirado.");
  });

  test("retorna erro de configuração quando JWT_SECRET não existe", async () => {
    delete process.env.JWT_SECRET;
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await request(createApp())
      .get("/private")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Erro na configuração de autenticação.");
    expect(consoleSpy).toHaveBeenCalled();
  });

  test("rejeita token sem identificador de usuário", async () => {
    const response = await request(createApp())
      .get("/private")
      .set("Authorization", `Bearer ${createToken({ role: "user" })}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Token de autenticação inválido.");
  });

  test("rejeita sessão quando a versão do token foi revogada", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue({ tokenVersion: 1 });

    const response = await request(createApp())
      .get("/private")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Sessão inválida ou expirada. Faça login novamente.");
  });

  test("rejeita token sem versão de sessão", async () => {
    const response = await request(createApp())
      .get("/private")
      .set("Authorization", `Bearer ${createToken({ sub: "user-123" })}`);

    expect(response.status).toBe(401);
  });

  test("aceita token válido e disponibiliza o identificador do usuário", async () => {
    const response = await request(createApp())
      .get("/private")
      .set("Authorization", `Bearer ${createToken()}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: "user-123" });
  });
});
