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
      { sub: integrationUserId, tokenVersion: 0 },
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
    await prisma.user.update({ where: { id: integrationUserId }, data: { tokenVersion: 0 } });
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
    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { fromAccount: { userId: "pix-concurrency-recipient" } },
          { toAccount: { userId: "pix-concurrency-recipient" } },
        ],
      },
    });
    await prisma.account.deleteMany({ where: { userId: "pix-concurrency-recipient" } });
    await prisma.user.delete({ where: { id: "pix-concurrency-recipient" } }).catch(() => undefined);
    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { fromAccount: { userId: "financial-concurrency-recipient" } },
          { toAccount: { userId: "financial-concurrency-recipient" } },
        ],
      },
    });
    await prisma.account.deleteMany({ where: { userId: "financial-concurrency-recipient" } });
    await prisma.user.delete({ where: { id: "financial-concurrency-recipient" } }).catch(() => undefined);
    await prisma.user.delete({ where: { id: integrationUserId } }).catch(() => undefined);
    await prisma.$disconnect();
  });


  it("invalida sessões existentes quando a versão do token do usuário muda", async () => {
    const app = createApp();

    await prisma.user.update({
      where: { id: integrationUserId },
      data: { tokenVersion: { increment: 1 } },
    });

    const response = await request(app)
      .post("/")
      .send({})
      .set("Authorization", `Bearer ${token}`);

    assert.equal(response.status, 401);
    assert.equal(response.body.message, "Sessão inválida ou expirada. Faça login novamente.");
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

  it("rejeita saldo negativo diretamente no PostgreSQL", async () => {
    await assert.rejects(
      prisma.$executeRaw`UPDATE "Account" SET "balance" = -0.01 WHERE "accountNumber" = '99887766'`,
    );

    const account = await prisma.account.findUnique({
      where: { accountNumber: "99887766" },
    });

    assert.equal(account?.balance.toString(), "1000");
  });

  it("rejeita valores de transação zerados ou negativos diretamente no PostgreSQL", async () => {
    const account = await prisma.account.findUniqueOrThrow({
      where: { accountNumber: "99887766" },
    });

    const transaction = await prisma.transaction.create({
      data: {
        type: "DEPOSIT",
        status: "COMPLETED",
        amount: "10.00",
        description: "Teste de integridade do valor",
        toAccountId: account.id,
      },
    });

    await assert.rejects(
      prisma.$executeRaw`UPDATE "Transaction" SET "amount" = 0 WHERE "id" = ${transaction.id}`,
    );
    await assert.rejects(
      prisma.$executeRaw`UPDATE "Transaction" SET "amount" = -1 WHERE "id" = ${transaction.id}`,
    );

    const persistedTransaction = await prisma.transaction.findUniqueOrThrow({
      where: { id: transaction.id },
    });

    assert.equal(persistedTransaction.amount.toString(), "10");
  });

  it("impede saques simultâneos que excedem o saldo e nunca permite saldo negativo", async () => {
    const app = createApp();
    const sendWithdrawal = (key: string) =>
      request(app)
        .post("/withdraw")
        .set("Authorization", `Bearer ${token}`)
        .set("Idempotency-Key", key)
        .send({ amount: "700.00" });

    const responses = await Promise.all([
      sendWithdrawal("postgres-race-withdraw-0001"),
      sendWithdrawal("postgres-race-withdraw-0002"),
    ]);

    assert.deepEqual(responses.map((response) => response.status).sort(), [201, 409]);

    const account = await prisma.account.findUnique({
      where: { accountNumber: "99887766" },
    });
    const withdrawals = await prisma.transaction.findMany({
      where: {
        fromAccount: { userId: integrationUserId },
        type: "WITHDRAWAL",
        status: "COMPLETED",
      },
    });

    assert.equal(account?.balance.toString(), "300");
    assert.equal(withdrawals.length, 1);
    assert.ok(Number(account?.balance) >= 0);
  });

  it("impede Pix simultâneos que excedem o saldo e mantém os saldos consistentes", async () => {
    const recipientUserId = "pix-concurrency-recipient";
    await prisma.user.upsert({
      where: { id: recipientUserId },
      update: {},
      create: {
        id: recipientUserId,
        name: "Pix Concurrency Recipient",
        email: "pix-concurrency-recipient@silverbank.test",
        password: "integration-test-password",
      },
    });

    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { fromAccount: { userId: recipientUserId } },
          { toAccount: { userId: recipientUserId } },
        ],
      },
    });
    await prisma.pixKey.deleteMany({
      where: { account: { userId: recipientUserId } },
    });
    await prisma.account.deleteMany({ where: { userId: recipientUserId } });

    const destination = await prisma.account.create({
      data: {
        userId: recipientUserId,
        accountNumber: "77665544",
        balance: "0.00",
      },
    });

    await prisma.pixKey.create({
      data: {
        type: "CPF",
        key: "12345678901",
        accountId: destination.id,
      },
    });

    const app = createApp();
    const sendPix = (idempotencyKey: string) =>
      request(app)
        .post("/pix")
        .set("Authorization", `Bearer ${token}`)
        .set("Idempotency-Key", idempotencyKey)
        .send({ key: "12345678901", amount: "700.00" });

    const responses = await Promise.all([
      sendPix("postgres-race-pix-0001"),
      sendPix("postgres-race-pix-0002"),
    ]);

    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);

    const [origin, pixDestination, pixTransactions] = await Promise.all([
      prisma.account.findUnique({ where: { accountNumber: "99887766" } }),
      prisma.account.findUnique({ where: { accountNumber: "77665544" } }),
      prisma.transaction.findMany({
        where: {
          fromAccount: { userId: integrationUserId },
          toAccount: { userId: recipientUserId },
          type: "PIX",
          status: "COMPLETED",
        },
      }),
    ]);

    assert.equal(origin?.balance.toString(), "300");
    assert.equal(pixDestination?.balance.toString(), "700");
    assert.equal(pixTransactions.length, 1);
    assert.ok(Number(origin?.balance) >= 0);
  });

  it("impede transferências simultâneas que excedem o saldo e mantém os saldos consistentes", async () => {
    const recipientUserId = "financial-concurrency-recipient";
    await prisma.user.upsert({
      where: { id: recipientUserId },
      update: {},
      create: {
        id: recipientUserId,
        name: "Concurrency Recipient",
        email: "financial-concurrency-recipient@silverbank.test",
        password: "integration-test-password",
      },
    });

    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { fromAccount: { userId: recipientUserId } },
          { toAccount: { userId: recipientUserId } },
        ],
      },
    });
    await prisma.account.deleteMany({ where: { userId: recipientUserId } });
    await prisma.account.create({
      data: {
        userId: recipientUserId,
        accountNumber: "88776655",
        balance: "0.00",
      },
    });

    const app = createApp();
    const sendTransfer = (key: string) =>
      request(app)
        .post("/transfer")
        .set("Authorization", `Bearer ${token}`)
        .set("Idempotency-Key", key)
        .send({ destinationAccount: "88776655", amount: "700.00" });

    const responses = await Promise.all([
      sendTransfer("postgres-race-transfer-0001"),
      sendTransfer("postgres-race-transfer-0002"),
    ]);

    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409]);

    const [origin, destination, transfers] = await Promise.all([
      prisma.account.findUnique({ where: { accountNumber: "99887766" } }),
      prisma.account.findUnique({ where: { accountNumber: "88776655" } }),
      prisma.transaction.findMany({
        where: {
          fromAccount: { userId: integrationUserId },
          toAccount: { userId: recipientUserId },
          type: "TRANSFER",
          status: "COMPLETED",
        },
      }),
    ]);

    assert.equal(origin?.balance.toString(), "300");
    assert.equal(destination?.balance.toString(), "700");
    assert.equal(transfers.length, 1);
    assert.ok(Number(origin?.balance) >= 0);

    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { fromAccount: { userId: recipientUserId } },
          { toAccount: { userId: recipientUserId } },
        ],
      },
    });
    await prisma.account.deleteMany({ where: { userId: recipientUserId } });
    await prisma.user.delete({ where: { id: recipientUserId } });
  });
});
