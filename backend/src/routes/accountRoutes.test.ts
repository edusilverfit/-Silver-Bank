import express from "express";
import request from "supertest";
import {
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

const prismaMock = {
  account: {
    findFirst: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    update: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    updateMany: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  transaction: {
    findMany: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    count: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  pixKey: {
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    findFirst: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    findMany: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    delete: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  $transaction: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
};

const txMock = {
  account: {
    findFirst: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    update: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    updateMany: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  transaction: {
    create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  pixKey: {
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
};

const authMock = {
  authMiddleware: (
    req: { userId?: string },
    _res: unknown,
    next: () => void,
  ) => {
    req.userId = "user-1";
    next();
  },
};

jest.doMock("../config/prisma.js", () => ({ prisma: prismaMock }));
jest.doMock("../middlewares/authMiddleware.js", () => authMock);
jest.doMock("../services/notificationService.js", () => ({
  createNotification: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
}));

const accountRoutes = require("./accountRoutes.js").default as typeof import("./accountRoutes.js").default;

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/", accountRoutes);
  return app;
}

describe("accountRoutes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function runTransaction() {
    prismaMock.$transaction.mockImplementation((...args: unknown[]) => {
      const callback = args[0] as (tx: typeof txMock) => Promise<unknown>;
      return callback(txMock);
    });
  }

  test("retorna 409 quando usuário já possui conta", async () => {
    prismaMock.account.findFirst.mockResolvedValue({ id: "account-1" });

    const response = await request(createApp()).post("/").send({});

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Este usuário já possui uma conta bancária.");
  });

  test("cria conta bancária quando usuário ainda não possui uma", async () => {
    prismaMock.account.findFirst.mockResolvedValue(null);
    prismaMock.account.create.mockResolvedValue({
      id: "account-1",
      accountNumber: "12345678",
      balance: 0,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const response = await request(createApp()).post("/").send({});

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(prismaMock.account.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ userId: "user-1" }),
    }));
  });

  test("retorna 404 quando não existe conta para consultar", async () => {
    prismaMock.account.findFirst.mockResolvedValue(null);

    const response = await request(createApp()).get("/");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Nenhuma conta bancária encontrada.");
  });

  test("rejeita depósito com valor inválido", async () => {
    const response = await request(createApp())
      .post("/deposit")
      .send({ amount: "0" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe um valor válido para o depósito.");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  test("rejeita saque com valor inválido", async () => {
    const response = await request(createApp())
      .post("/withdraw")
      .send({ amount: "-10" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe um valor válido para o saque.");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  test("rejeita tipo de chave Pix não permitido", async () => {
    const response = await request(createApp())
      .post("/pix-keys")
      .send({ type: "RANDOM", key: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Tipo de chave Pix inválido.");
  });

  test("rejeita e-mail inválido como chave Pix", async () => {
    const response = await request(createApp())
      .post("/pix-keys")
      .send({ type: "EMAIL", key: "email-invalido" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("E-mail inválido.");
  });

  test("rejeita CPF com quantidade incorreta de dígitos", async () => {
    const response = await request(createApp())
      .post("/pix-keys")
      .send({ type: "CPF", key: "12345" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O CPF deve conter 11 dígitos.");
  });

  test("rejeita telefone inválido como chave Pix", async () => {
    const response = await request(createApp())
      .post("/pix-keys")
      .send({ type: "PHONE", key: "123" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Telefone inválido.");
  });

  test("rejeita Pix sem chave de destino", async () => {
    const response = await request(createApp())
      .post("/pix")
      .send({ amount: "10.00" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe a chave Pix do destinatário.");
  });

  test("rejeita Pix com valor inválido", async () => {
    const response = await request(createApp())
      .post("/pix")
      .send({ key: "chave-destino", amount: "0" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe um valor válido.");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  test("rejeita transferência com conta de destino inválida", async () => {
    const response = await request(createApp())
      .post("/transfer")
      .send({ destinationAccount: "123", amount: "10.00" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Número da conta de destino inválido.");
  });

  test("rejeita transferência acima do limite permitido", async () => {
    const response = await request(createApp())
      .post("/transfer")
      .send({ destinationAccount: "12345678", amount: "50000.01" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe um valor válido. O limite é R$ 50.000,00.");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  test("realiza depósito válido e registra a movimentação", async () => {
    runTransaction();
    txMock.account.findFirst.mockResolvedValue({
      id: "account-1",
      accountNumber: "12345678",
      balance: 1000,
    });
    txMock.account.update.mockResolvedValue({
      id: "account-1",
      accountNumber: "12345678",
      balance: 1100,
    });
    txMock.transaction.create.mockResolvedValue({
      id: "transaction-1",
      amount: "100",
    });

    const response = await request(createApp())
      .post("/deposit")
      .send({ amount: "100" });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.deposit.transactionId).toBe("transaction-1");
  });

  test("retorna 404 quando depósito não encontra conta", async () => {
    runTransaction();
    txMock.account.findFirst.mockResolvedValue(null);

    const response = await request(createApp())
      .post("/deposit")
      .send({ amount: "100" });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Conta bancária não encontrada.");
  });

  test("retorna 409 quando saque excede o saldo", async () => {
    runTransaction();
    txMock.account.findFirst.mockResolvedValue({
      id: "account-1",
      balance: 50,
    });

    const response = await request(createApp())
      .post("/withdraw")
      .send({ amount: "100" });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Saldo insuficiente para realizar o saque.");
  });

  test("realiza saque válido e registra a movimentação", async () => {
    runTransaction();
    txMock.account.findFirst.mockResolvedValue({
      id: "account-1",
      accountNumber: "12345678",
      balance: 200,
    });
    txMock.account.updateMany.mockResolvedValue({ count: 1 });
    txMock.account.findUnique.mockResolvedValue({
      id: "account-1",
      accountNumber: "12345678",
      balance: 100,
    });
    txMock.transaction.create.mockResolvedValue({
      id: "transaction-2",
      amount: "100",
    });

    const response = await request(createApp())
      .post("/withdraw")
      .send({ amount: "100" });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.withdrawal.transactionId).toBe("transaction-2");
  });

  test("rejeita data inválida na consulta do extrato", async () => {
    const response = await request(createApp())
      .get("/statement")
      .query({ startDate: "data-invalida" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Data inicial inválida.");
  });

  test("retorna 404 ao consultar extrato sem conta", async () => {
    prismaMock.account.findFirst.mockResolvedValue(null);

    const response = await request(createApp()).get("/statement");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Conta bancária não encontrada.");
  });

  test("retorna extrato paginado quando a conta existe", async () => {
    prismaMock.account.findFirst.mockResolvedValue({
      id: "account-1",
      accountNumber: "12345678",
    });
    prismaMock.transaction.findMany.mockResolvedValue([]);
    prismaMock.transaction.count.mockResolvedValue(0);

    const response = await request(createApp()).get("/statement");

    expect(response.status).toBe(200);
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });
  });

  test("retorna 404 ao consultar chaves Pix sem conta", async () => {
    prismaMock.account.findFirst.mockResolvedValue(null);

    const response = await request(createApp()).get("/pix-keys");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Conta bancária não encontrada.");
  });

  test("mapeia falha de chave Pix não encontrada", async () => {
    prismaMock.$transaction.mockRejectedValue(new Error("PIX_KEY_NOT_FOUND"));

    const response = await request(createApp())
      .post("/pix")
      .send({ key: "destino@example.com", amount: "10.00" });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Chave Pix não encontrada.");
  });

  test("mapeia falha de conta de destino não encontrada em transferência", async () => {
    prismaMock.$transaction.mockRejectedValue(new Error("DESTINATION_ACCOUNT_NOT_FOUND"));

    const response = await request(createApp())
      .post("/transfer")
      .send({ destinationAccount: "12345678", amount: "10.00" });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Conta de destino não encontrada.");
  });

});
