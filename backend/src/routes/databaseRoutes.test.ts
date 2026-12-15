import express from "express";
import request from "supertest";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

const prismaMock = {
  $connect: jest.fn<(...args: any[]) => Promise<void>>(),
  $queryRaw: jest.fn<(...args: any[]) => Promise<unknown>>(),
};

jest.doMock("../prisma.js", () => ({ prisma: prismaMock }));

const databaseRoutes = require("./databaseRoutes.js").default as typeof import("./databaseRoutes.js").default;

describe("GET / database route", () => {
  const app = express();

  beforeEach(() => {
    jest.clearAllMocks();
    app.use("/", databaseRoutes);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("retorna sucesso quando o banco está conectado", async () => {
    prismaMock.$connect.mockResolvedValue(undefined);
    prismaMock.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Silver Bank conectado ao PostgreSQL!",
      database: "online",
    });
    expect(prismaMock.$connect).toHaveBeenCalledTimes(1);
    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
  });

  test("retorna erro 500 quando a conexão falha", async () => {
    const error = new Error("connection failed");
    prismaMock.$connect.mockRejectedValue(error);
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await request(app).get("/");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "Erro na conexão com o banco de dados.",
    });
    expect(consoleSpy).toHaveBeenCalled();
  });
});
