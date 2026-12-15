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
  idempotencyRecord: {
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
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
  idempotencyRecord: {
    create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  pixKey: {
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
};

const notificationMock = jest.fn<(...args: unknown[]) => Promise<unknown>>();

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
  createNotification: notificationMock,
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
    notificationMock.mockResolvedValue({});
    prismaMock.idempotencyRecord.findUnique.mockResolvedValue(null);
    txMock.idempotencyRecord.create.mockResolvedValue({});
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

  test("retorna 409 quando duas criações concorrentes violam a unicidade do usuário", async () => {
    prismaMock.account.findFirst.mockResolvedValue(null);
    prismaMock.account.create.mockRejectedValue(
      Object.assign(new Error("Unique constraint failed"), {
        code: "P2002",
        meta: { target: ["userId"] },
      }),
    );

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

  test("exige chave de idempotência para depósito válido", async () => {
    const response = await request(createApp())
      .post("/deposit")
      .send({ amount: "100" });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("Idempotency-Key");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  test("reutiliza a resposta do depósito sem executar a operação novamente", async () => {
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
      id: "transaction-idempotent",
      amount: "100",
    });

    const firstResponse = await request(createApp())
      .post("/deposit")
      .set("Idempotency-Key", "deposit-replay-0001")
      .send({ amount: "100" });

    const savedRecord = txMock.idempotencyRecord.create.mock.calls[0][0] as {
      data: { fingerprint: string; response: unknown; statusCode: number };
    };
    prismaMock.idempotencyRecord.findUnique.mockResolvedValue(savedRecord.data);

    const secondResponse = await request(createApp())
      .post("/deposit")
      .set("Idempotency-Key", "deposit-replay-0001")
      .send({ amount: "100" });

    expect(firstResponse.status).toBe(201);
    expect(secondResponse.status).toBe(201);
    expect(secondResponse.body.deposit.transactionId).toBe("transaction-idempotent");
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
  });

  test("rejeita reutilização da chave com dados diferentes", async () => {
    prismaMock.idempotencyRecord.findUnique.mockResolvedValue({
      fingerprint: "fingerprint-de-outra-operacao",
      statusCode: 201,
      response: { success: true },
    });

    const response = await request(createApp())
      .post("/deposit")
      .set("Idempotency-Key", "deposit-replay-0002")
      .send({ amount: "150" });

    expect(response.status).toBe(409);
    expect(response.body.message).toContain("outra operação");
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
      .set("Idempotency-Key", "deposit-test-0001")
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
      .set("Idempotency-Key", "deposit-test-0001")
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
      .set("Idempotency-Key", "withdraw-test-0001")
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
      .set("Idempotency-Key", "withdraw-test-0001")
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
      .set("Idempotency-Key", "pix-test-0001")
      .send({ key: "destino@example.com", amount: "10.00" });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Chave Pix não encontrada.");
  });

  test("mapeia falha de conta de destino não encontrada em transferência", async () => {
    prismaMock.$transaction.mockRejectedValue(new Error("DESTINATION_ACCOUNT_NOT_FOUND"));

    const response = await request(createApp())
      .post("/transfer")
      .set("Idempotency-Key", "transfer-test-0001")
      .send({ destinationAccount: "12345678", amount: "10.00" });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Conta de destino não encontrada.");
  });


  test("cadastra chave Pix após validar conta e chave", async () => {
    prismaMock.account.findFirst.mockResolvedValue({
      id: "account-1",
      accountNumber: "12345678",
    });
    prismaMock.pixKey.findUnique.mockResolvedValue(null);
    prismaMock.pixKey.create.mockResolvedValue({
      id: "pix-key-1",
      type: "EMAIL",
      key: "cliente@example.com",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const response = await request(createApp())
      .post("/pix-keys")
      .send({ type: "EMAIL", key: " CLIENTE@EXAMPLE.COM " });

    expect(response.status).toBe(201);
    expect(response.body.pixKey.key).toBe("cliente@example.com");
    expect(prismaMock.pixKey.create).toHaveBeenCalledWith({
      data: {
        type: "EMAIL",
        key: "cliente@example.com",
        accountId: "account-1",
      },
    });
    expect(notificationMock).toHaveBeenCalled();
  });

  test("retorna chaves Pix cadastradas na conta", async () => {
    prismaMock.account.findFirst.mockResolvedValue({ id: "account-1" });
    prismaMock.pixKey.findMany.mockResolvedValue([
      { id: "pix-key-1", type: "EMAIL", key: "cliente@example.com" },
    ]);

    const response = await request(createApp()).get("/pix-keys");

    expect(response.status).toBe(200);
    expect(response.body.pixKeys).toHaveLength(1);
  });

  test("exclui chave Pix pertencente à conta do usuário", async () => {
    prismaMock.account.findFirst.mockResolvedValue({ id: "account-1" });
    prismaMock.pixKey.findFirst.mockResolvedValue({
      id: "pix-key-1",
      type: "EMAIL",
    });
    prismaMock.pixKey.delete.mockResolvedValue({ id: "pix-key-1" });

    const response = await request(createApp()).delete("/pix-keys/pix-key-1");

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Chave Pix excluída com sucesso!");
    expect(prismaMock.pixKey.delete).toHaveBeenCalledWith({
      where: { id: "pix-key-1" },
    });
  });

  test("retorna 400 para tipo de transação inválido no PDF", async () => {
    prismaMock.account.findFirst.mockResolvedValue({
      id: "account-1",
      accountNumber: "12345678",
      balance: 100,
      user: { name: "Cliente" },
    });

    const response = await request(createApp())
      .get("/statement/pdf")
      .query({ type: "INVALID" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Tipo de transação inválido.");
  });

  test("realiza Pix entre contas diferentes", async () => {
    runTransaction();
    txMock.account.findFirst.mockResolvedValue({
      id: "origin",
      balance: 1000,
    });
    txMock.pixKey.findUnique.mockResolvedValue({
      account: {
        id: "destination",
        accountNumber: "87654321",
        userId: "user-2",
      },
    });
    txMock.account.updateMany.mockResolvedValue({ count: 1 });
    txMock.account.update.mockResolvedValue({});
    txMock.transaction.create.mockResolvedValue({ id: "pix-transaction-1" });
    txMock.account.findUnique.mockResolvedValue({ balance: 900 });

    const response = await request(createApp())
      .post("/pix")
      .set("Idempotency-Key", "pix-test-0002")
      .send({ key: "destino@example.com", amount: "100" });

    expect(response.status).toBe(200);
    expect(response.body.pix.transactionId).toBe("pix-transaction-1");
    expect(notificationMock).toHaveBeenCalledTimes(2);
  });

  test("realiza transferência bancária entre contas diferentes", async () => {
    runTransaction();
    txMock.account.findFirst.mockResolvedValue({
      id: "origin",
      balance: 1000,
    });
    txMock.account.findUnique
      .mockResolvedValueOnce({
        id: "destination",
        accountNumber: "87654321",
        userId: "user-2",
      })
      .mockResolvedValueOnce({ balance: 900 });
    txMock.account.updateMany.mockResolvedValue({ count: 1 });
    txMock.account.update.mockResolvedValue({});
    txMock.transaction.create.mockResolvedValue({ id: "transfer-transaction-1" });

    const response = await request(createApp())
      .post("/transfer")
      .set("Idempotency-Key", "transfer-test-0002")
      .send({ destinationAccount: "87654321", amount: "100" });

    expect(response.status).toBe(200);
    expect(response.body.transfer.transactionId).toBe("transfer-transaction-1");
    expect(notificationMock).toHaveBeenCalledTimes(2);
  });


  test("evita depósito duplicado quando duas requisições concorrem com a mesma chave", async () => {
    let firstTransaction: Promise<unknown> | undefined;
    let transactionCalls = 0;
    let precheckCalls = 0;
    let releasePrechecks!: () => void;
    const bothPrechecks = new Promise<void>((resolve) => {
      releasePrechecks = resolve;
    });
    let persistedRecord: unknown = null;

    prismaMock.idempotencyRecord.findUnique.mockImplementation(async () => {
      precheckCalls += 1;
      if (precheckCalls <= 2) {
        if (precheckCalls === 2) releasePrechecks();
        await bothPrechecks;
        return null;
      }
      return persistedRecord;
    });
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
      id: "transaction-race-1",
      amount: "100",
    });
    txMock.idempotencyRecord.create.mockImplementation(async (args: unknown) => {
      persistedRecord = (args as { data: unknown }).data;
      return {};
    });

    prismaMock.$transaction.mockImplementation((...args: unknown[]) => {
      transactionCalls += 1;
      if (transactionCalls === 1) {
        const callback = args[0] as (tx: typeof txMock) => Promise<unknown>;
        firstTransaction = callback(txMock);
        return firstTransaction;
      }

      return (async () => {
        await firstTransaction;
        throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
      })();
    });

    const app = createApp();
    const sendDeposit = () => request(app)
      .post("/deposit")
      .set("Idempotency-Key", "deposit-race-0001")
      .send({ amount: "100" });

    const [firstResponse, concurrentResponse] = await Promise.all([
      sendDeposit(),
      sendDeposit(),
    ]);

    expect(firstResponse.status).toBe(201);
    expect(concurrentResponse.status).toBe(201);
    expect(concurrentResponse.body).toEqual(firstResponse.body);
    expect(transactionCalls).toBe(2);
    expect(txMock.account.update).toHaveBeenCalledTimes(1);
    expect(txMock.transaction.create).toHaveBeenCalledTimes(1);
    expect(txMock.idempotencyRecord.create).toHaveBeenCalledTimes(1);
  });

  test("rejeita Pix com valor numérico fora do limite finito", async () => {
    const response = await request(createApp())
      .post("/pix")
      .set("Idempotency-Key", "pix-overflow-0001")
      .send({ key: "destino@example.com", amount: "9".repeat(400) });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe um valor válido.");
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

});
