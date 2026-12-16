import type { Response } from "express";
import {
  beforeEach,
  afterEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

const prismaMock = {
  user: {
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    update: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  passwordResetToken: {
    deleteMany: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  $transaction: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
};

const txMock = {
  user: {
    create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    update: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  account: {
    create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  passwordResetToken: {
    updateMany: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
};

const bcryptMock = {
  hash: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  compare: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
};

const jwtMock = {
  sign: jest.fn<(...args: unknown[]) => string>(),
};

const emailMock = {
  sendPasswordResetEmail: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
};

const notificationMock = {
  createNotification: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
};

const securityMock = {
  createSecurityActivity: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
};

jest.doMock("../config/prisma.js", () => ({ prisma: prismaMock }));
jest.doMock("bcryptjs", () => ({ __esModule: true, default: bcryptMock }));
jest.doMock("jsonwebtoken", () => ({ __esModule: true, default: jwtMock }));
jest.doMock("../services/emailService.js", () => emailMock);
jest.doMock("../services/notificationService.js", () => notificationMock);
jest.doMock("../services/securityActivityService.js", () => securityMock);

const {
  register,
  login,
  updateProfile,
  changePassword,
  requestPasswordReset,
  resetPassword,
} = require("./authControllers.js") as typeof import("./authControllers.js");

type ControllerRequest = {
  body: Record<string, unknown>;
  userId?: string;
};

function makeRequest(body: Record<string, unknown> = {}, userId?: string) {
  return { body, userId } as unknown as ControllerRequest;
}

function makeResponse() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
}

function configureTransaction() {
  prismaMock.$transaction.mockImplementation((...args: unknown[]) => {
    const callback = args[0] as (tx: typeof txMock) => Promise<unknown>;
    return callback(txMock);
  });
}

describe("authControllers", () => {
  const originalJwtSecret = process.env.JWT_SECRET;
  const originalFrontendUrl = process.env.FRONTEND_URL;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = "test-jwt-secret";
    process.env.FRONTEND_URL = "https://silver-bank.example";
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.update.mockResolvedValue({ id: "user-1" });
    txMock.user.create.mockResolvedValue({
      id: "user-1",
      name: "Cliente Silver",
      email: "cliente@example.com",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });
    txMock.account.create.mockResolvedValue({
      id: "account-1",
      accountNumber: "12345678",
      balance: 0,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });
    txMock.passwordResetToken.updateMany.mockResolvedValue({ count: 1 });
    bcryptMock.hash.mockResolvedValue("hashed-password");
    bcryptMock.compare.mockResolvedValue(true);
    jwtMock.sign.mockReturnValue("signed-token");
    notificationMock.createNotification.mockResolvedValue({});
    securityMock.createSecurityActivity.mockResolvedValue({});
    emailMock.sendPasswordResetEmail.mockResolvedValue(true);
    configureTransaction();
  });

  afterEach(() => {
    if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwtSecret;

    if (originalFrontendUrl === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = originalFrontendUrl;

    jest.restoreAllMocks();
  });

  test("register valida campos obrigatórios", async () => {
    const res = makeResponse();
    await register(makeRequest({ name: "", email: "", password: "" }) as never, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Preencha todos os campos.",
    });
  });

  test("register rejeita senha curta", async () => {
    const res = makeResponse();
    await register(makeRequest({
      name: "Cliente",
      email: "cliente@example.com",
      password: "1234567",
    }) as never, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(bcryptMock.hash).not.toHaveBeenCalled();
  });

  test("register rejeita e-mail já cadastrado", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "existing-user" });
    const res = makeResponse();

    await register(makeRequest({
      name: "Cliente",
      email: " CLIENTE@EXAMPLE.COM ",
      password: "senha-segura",
    }) as never, res);

    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { email: "cliente@example.com" },
    });
    expect(res.status).toHaveBeenCalledWith(409);
  });

  test("register cria usuário e conta em uma transação", async () => {
    const res = makeResponse();

    await register(makeRequest({
      name: " Cliente Silver ",
      email: " CLIENTE@EXAMPLE.COM ",
      password: "senha-segura",
    }) as never, res);

    expect(bcryptMock.hash).toHaveBeenCalledWith("senha-segura", 10);
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(txMock.user.create).toHaveBeenCalled();
    expect(txMock.account.create).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test("login valida e-mail e senha", async () => {
    const res = makeResponse();
    await login(makeRequest({ email: "", password: "" }) as never, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("login retorna 401 quando usuário não existe", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const res = makeResponse();

    await login(makeRequest({
      email: "cliente@example.com",
      password: "senha-segura",
    }) as never, res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(bcryptMock.compare).not.toHaveBeenCalled();
  });

  test("login registra tentativa quando a senha está incorreta", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "user-1",
      name: "Cliente",
      email: "cliente@example.com",
      password: "hash",
    });
    bcryptMock.compare.mockResolvedValue(false);
    const res = makeResponse();

    await login(makeRequest({
      email: "cliente@example.com",
      password: "senha-incorreta",
    }) as never, res);

    expect(securityMock.createSecurityActivity).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("login retorna token quando as credenciais são válidas", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "user-1",
      name: "Cliente",
      email: "cliente@example.com",
      password: "hash",
    });
    const res = makeResponse();

    await login(makeRequest({
      email: " CLIENTE@EXAMPLE.COM ",
      password: "senha-segura",
    }) as never, res);

    expect(jwtMock.sign).toHaveBeenCalled();
    expect(securityMock.createSecurityActivity).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      token: "signed-token",
    }));
  });

  test("updateProfile rejeita e-mail inválido", async () => {
    const res = makeResponse();
    await updateProfile(makeRequest({
      name: "Cliente",
      email: "email-invalido",
    }, "user-1") as never, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("updateProfile rejeita e-mail pertencente a outro usuário", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "user-2" });
    const res = makeResponse();

    await updateProfile(makeRequest({
      name: "Cliente",
      email: "cliente@example.com",
    }, "user-1") as never, res);

    expect(res.status).toHaveBeenCalledWith(409);
  });

  test("updateProfile atualiza dados normalizados", async () => {
    const updatedUser = { id: "user-1", name: "Cliente Silver", email: "cliente@example.com" };
    prismaMock.user.findUnique.mockResolvedValue({ id: "user-1" });
    prismaMock.user.update.mockResolvedValue(updatedUser);
    const res = makeResponse();

    await updateProfile(makeRequest({
      name: " Cliente Silver ",
      email: " CLIENTE@EXAMPLE.COM ",
    }, "user-1") as never, res);

    expect(prismaMock.user.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { name: "Cliente Silver", email: "cliente@example.com" },
    }));
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test("changePassword rejeita nova senha curta", async () => {
    const res = makeResponse();
    await changePassword(makeRequest({
      currentPassword: "senha-atual",
      newPassword: "123",
    }, "user-1") as never, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("changePassword retorna 404 quando usuário não existe", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const res = makeResponse();

    await changePassword(makeRequest({
      currentPassword: "senha-atual",
      newPassword: "senha-nova-segura",
    }, "user-1") as never, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("changePassword rejeita senha atual incorreta", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "user-1", password: "hash" });
    bcryptMock.compare.mockResolvedValue(false);
    const res = makeResponse();

    await changePassword(makeRequest({
      currentPassword: "senha-incorreta",
      newPassword: "senha-nova-segura",
    }, "user-1") as never, res);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("changePassword impede reutilização da senha atual", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "user-1", password: "hash" });
    bcryptMock.compare
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true);
    const res = makeResponse();

    await changePassword(makeRequest({
      currentPassword: "senha-atual",
      newPassword: "senha-atual",
    }, "user-1") as never, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("changePassword atualiza senha e registra eventos", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: "user-1", password: "old-hash" });
    bcryptMock.compare
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    const res = makeResponse();

    await changePassword(makeRequest({
      currentPassword: "senha-atual",
      newPassword: "senha-nova-segura",
    }, "user-1") as never, res);

    expect(prismaMock.user.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { password: "hashed-password", tokenVersion: { increment: 1 } },
    }));
    expect(notificationMock.createNotification).toHaveBeenCalled();
    expect(securityMock.createSecurityActivity).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test("requestPasswordReset não revela quando e-mail não existe", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    const res = makeResponse();

    await requestPasswordReset(makeRequest({ email: "cliente@example.com" }) as never, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
    expect(prismaMock.passwordResetToken.create).not.toHaveBeenCalled();
  });

  test("requestPasswordReset cria token e envia e-mail", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: "user-1",
      name: "Cliente",
      email: "cliente@example.com",
    });
    const res = makeResponse();

    await requestPasswordReset(makeRequest({ email: " CLIENTE@EXAMPLE.COM " }) as never, res);

    expect(prismaMock.passwordResetToken.deleteMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
    });
    expect(prismaMock.passwordResetToken.create).toHaveBeenCalled();
    expect(emailMock.sendPasswordResetEmail).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test("resetPassword rejeita senha curta", async () => {
    const res = makeResponse();
    await resetPassword(makeRequest({
      token: "token",
      newPassword: "123",
    }) as never, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("resetPassword rejeita token inexistente", async () => {
    prismaMock.passwordResetToken.findUnique.mockResolvedValue(null);
    const res = makeResponse();

    await resetPassword(makeRequest({
      token: "token-invalido",
      newPassword: "senha-nova-segura",
    }) as never, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("resetPassword consome token e atualiza senha", async () => {
    prismaMock.passwordResetToken.findUnique.mockResolvedValue({
      id: "reset-1",
      userId: "user-1",
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    const res = makeResponse();

    await resetPassword(makeRequest({
      token: "token-valido",
      newPassword: "senha-nova-segura",
    }) as never, res);

    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1);
    expect(txMock.passwordResetToken.updateMany).toHaveBeenCalled();
    expect(txMock.user.update).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });
});
