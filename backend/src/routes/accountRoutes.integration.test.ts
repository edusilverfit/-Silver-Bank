import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";
import accountRoutes from "./accountRoutes.js";

const integrationUserId = "idempotency-integration-user";
const jwtSecret = "integration-test-jwt-secret";

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/", accountRoutes);
  return app;
}

describe("accountRoutes - PostgreSQL integration", () => {
  let token: string;

  before(async () => {
    process.env.JWT_SECRET = jwtSecret;
    token = jwt.sign(
      { sub: integrationUserId },
      jwtSecret,
      {
        algorithm: "HS256",
        issuer: "silver-bank-api",
        audience: "silver-bank-users",
        expiresIn: "5m",
      },
    );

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
    await prisma.notification.deleteMany({ where: { userId: integrationUserId } });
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

  after(async () => {
    await prisma.idempotencyRecord.deleteMany({ where: { userId: integrationUserId } });
    await prisma.notification.deleteMany({ where: { userId: integrationUserId } });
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

  it("impede duas contas para o mesmo usuário em criações simultâneas", async () => {
    await prisma.account.deleteMany({ where: { userId: integrationUserId } });

    const app = createApp();
    const createAccount = () =>
      request(app)
        .post("/")
        .set("Authorization", `Bearer ${token}`)
        .send({});

    const responses = await Promise.all([createAccount(), createAccount()]);
    const statuses = responses.map((response) => response.status).sort();

    assert.deepEqual(statuses, [201, 409]);

    const accounts = await prisma.account.findMany({
      where: { userId: integrationUserId },
    });
    assert.equal(accounts.length, 1);
  });

  it("persiste apenas um depósito quando duas requisições simultâneas usam a mesma chave", async () => {
    const app = createApp();
    const idempotencyKey = "postgres-race-deposit-0001";
    const sendDeposit = () =>
      request(app)
        .post("/deposit")
        .set("Authorization", `Bearer ${token}`)
        .set("Idempotency-Key", idempotencyKey)
        .send({ amount: "125.00" });

    const [firstResponse, concurrentResponse] = await Promise.all([
      sendDeposit(),
      sendDeposit(),
    ]);

    assert.equal(firstResponse.status, 201);
    assert.equal(concurrentResponse.status, 201);
    assert.deepEqual(concurrentResponse.body, firstResponse.body);

    const [account, transactions, records] = await Promise.all([
      prisma.account.findUnique({ where: { accountNumber: "99887766" } }),
      prisma.transaction.findMany({
        where: { toAccount: { userId: integrationUserId }, type: "DEPOSIT" },
      }),
      prisma.idempotencyRecord.findMany({
        where: { userId: integrationUserId, key: idempotencyKey },
      }),
    ]);

    assert.equal(account?.balance.toString(), "1125");
    assert.equal(transactions.length, 1);
    assert.equal(records.length, 1);
    assert.deepEqual(records[0].response, firstResponse.body);

    const replayResponse = await sendDeposit();
    assert.equal(replayResponse.status, 201);
    assert.deepEqual(replayResponse.body, firstResponse.body);

    const conflictingResponse = await request(app)
      .post("/deposit")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", idempotencyKey)
      .send({ amount: "200.00" });

    assert.equal(conflictingResponse.status, 409);

    const finalAccount = await prisma.account.findUnique({
      where: { accountNumber: "99887766" },
    });
    const finalTransactions = await prisma.transaction.count({
      where: { toAccount: { userId: integrationUserId }, type: "DEPOSIT" },
    });
    assert.equal(finalAccount?.balance.toString(), "1125");
    assert.equal(finalTransactions, 1);
  });
});
