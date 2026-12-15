import express from "express";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";
import { prisma } from "../config/prisma.js";

const integrationUserId = "idempotency-integration-user";

jest.doMock("../middlewares/authMiddleware.js", () => ({
  authMiddleware: (
    req: { userId?: string },
    _res: unknown,
    next: () => void,
  ) => {
    req.userId = "idempotency-integration-user";
    next();
  },
}));

jest.doMock("../services/notificationService.js", () => ({
  createNotification: jest.fn<(...args: unknown[]) => Promise<unknown>>().mockResolvedValue({}),
}));

const accountRoutes = require("./accountRoutes.js").default as typeof import("./accountRoutes.js").default;

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/", accountRoutes);
  return app;
}

describe("accountRoutes - PostgreSQL idempotency integration", () => {
  beforeAll(async () => {
    await prisma.user.upsert({
      where: { id: integrationUserId },
      update: {},
      create: {
        id: integrationUserId,
        name: "Idempotency Integration",
        email: "idempotency-integration@silverbank.test",
        password: "integration-test-password",
      },
    });
  });

  beforeEach(async () => {
    await prisma.idempotencyRecord.deleteMany({ where: { userId: integrationUserId } });
    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { fromAccount: { userId: integrationUserId } },
          { toAccount: { userId: integrationUserId } },
        ],
      },
    });
    await prisma.account.deleteMany({ where: { userId: integrationUserId } });
    await prisma.account.create({
      data: {
        userId: integrationUserId,
        accountNumber: "99887766",
        balance: "1000.00",
      },
    });
  });

  afterAll(async () => {
    await prisma.idempotencyRecord.deleteMany({ where: { userId: integrationUserId } });
    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { fromAccount: { userId: integrationUserId } },
          { toAccount: { userId: integrationUserId } },
        ],
      },
    });
    await prisma.account.deleteMany({ where: { userId: integrationUserId } });
    await prisma.user.delete({ where: { id: integrationUserId } }).catch(() => undefined);
    await prisma.$disconnect();
  });

  test("persiste apenas um depósito quando duas requisições simultâneas usam a mesma chave", async () => {
    const app = createApp();
    const idempotencyKey = "postgres-race-deposit-0001";
    const sendDeposit = () =>
      request(app)
        .post("/deposit")
        .set("Idempotency-Key", idempotencyKey)
        .send({ amount: "125.00" });

    const [firstResponse, concurrentResponse] = await Promise.all([
      sendDeposit(),
      sendDeposit(),
    ]);

    expect(firstResponse.status).toBe(201);
    expect(concurrentResponse.status).toBe(201);
    expect(concurrentResponse.body).toEqual(firstResponse.body);

    const [account, transactions, records] = await Promise.all([
      prisma.account.findUnique({ where: { accountNumber: "99887766" } }),
      prisma.transaction.findMany({
        where: { toAccount: { userId: integrationUserId }, type: "DEPOSIT" },
      }),
      prisma.idempotencyRecord.findMany({
        where: { userId: integrationUserId, key: idempotencyKey },
      }),
    ]);

    expect(account?.balance.toString()).toBe("1125");
    expect(transactions).toHaveLength(1);
    expect(records).toHaveLength(1);
    expect(records[0].response).toEqual(firstResponse.body);
  });
});
