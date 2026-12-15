import express, { type Response } from "express";
import request from "supertest";
import {
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";

const prismaMock = {
  user: {
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
};

function controller(status: number, body: unknown) {
  return (_req: unknown, res: Response) => res.status(status).json(body);
}

const controllerMocks = {
  register: jest.fn(controller(201, { route: "register" })),
  login: jest.fn(controller(200, { route: "login" })),
  updateProfile: jest.fn(controller(200, { route: "profile" })),
  changePassword: jest.fn(controller(200, { route: "change-password" })),
  requestPasswordReset: jest.fn(controller(200, { route: "forgot-password" })),
  resetPassword: jest.fn(controller(200, { route: "reset-password" })),
};

jest.doMock("../controllers/authControllers.js", () => controllerMocks);
jest.doMock("../middlewares/authMiddleware.js", () => ({
  authMiddleware: (req: { userId?: string }, _res: unknown, next: () => void) => {
    req.userId = "user-1";
    next();
  },
}));
jest.doMock("../config/prisma.js", () => ({ prisma: prismaMock }));

const authRoutes = require("./authRoutes.js").default as typeof import("./authRoutes.js").default;

function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/", authRoutes);
  return app;
}

describe("authRoutes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("encaminha cadastro, login e recuperação de senha aos controllers", async () => {
    const app = createApp();

    expect((await request(app).post("/register").send({})).status).toBe(201);
    expect((await request(app).post("/login").send({})).status).toBe(200);
    expect((await request(app).post("/forgot-password").send({})).status).toBe(200);
    expect((await request(app).post("/reset-password").send({})).status).toBe(200);

    expect(controllerMocks.register).toHaveBeenCalled();
    expect(controllerMocks.login).toHaveBeenCalled();
    expect(controllerMocks.requestPasswordReset).toHaveBeenCalled();
    expect(controllerMocks.resetPassword).toHaveBeenCalled();
  });

  test("protege atualização de perfil e alteração de senha", async () => {
    const app = createApp();

    expect((await request(app).put("/profile").send({})).status).toBe(200);
    expect((await request(app).put("/change-password").send({})).status).toBe(200);

    expect(controllerMocks.updateProfile).toHaveBeenCalled();
    expect(controllerMocks.changePassword).toHaveBeenCalled();
  });

  test("retorna dados do usuário autenticado", async () => {
    const user = { id: "user-1", name: "Cliente", email: "cliente@example.com" };
    prismaMock.user.findUnique.mockResolvedValue(user);

    const response = await request(createApp()).get("/me");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Dados do usuário encontrados!",
      user,
    });
  });

  test("retorna 404 quando usuário autenticado não existe", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    const response = await request(createApp()).get("/me");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Usuário não encontrado.");
  });

  test("retorna 500 quando consulta do usuário falha", async () => {
    prismaMock.user.findUnique.mockRejectedValue(new Error("database"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await request(createApp()).get("/me");

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Erro ao buscar dados do usuário.");
    expect(consoleSpy).toHaveBeenCalled();
  });
});
