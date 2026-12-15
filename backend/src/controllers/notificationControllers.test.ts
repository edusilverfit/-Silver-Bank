import type { Response } from "express";
import {
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";
import type { AuthRequest } from "../middlewares/authMiddleware.js";

const serviceMock = {
  getNotifications: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  markNotificationAsRead: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  markAllNotificationsAsRead: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
};

jest.doMock("../services/notificationService.js", () => serviceMock);

const {
  listNotifications,
  readNotification,
  readAllNotifications,
} = require("./notificationControllers.js") as typeof import("./notificationControllers.js");

function makeRequest(userId?: string, id?: string) {
  return {
    userId,
    params: id === undefined ? {} : { id },
  } as unknown as AuthRequest;
}

function makeResponse() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
}

describe("notificationControllers", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("retorna 401 ao listar notificações sem usuário autenticado", async () => {
    const res = makeResponse();
    await listNotifications(makeRequest(), res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Usuário não autenticado.",
    });
  });

  test("retorna notificações do usuário", async () => {
    const result = { notifications: [{ id: "n-1" }], unreadCount: 1 };
    serviceMock.getNotifications.mockResolvedValue(result);
    const res = makeResponse();

    await listNotifications(makeRequest("user-1"), res);

    expect(serviceMock.getNotifications).toHaveBeenCalledWith("user-1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(result);
  });

  test("retorna 500 quando a consulta de notificações falha", async () => {
    serviceMock.getNotifications.mockRejectedValue(new Error("database"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const res = makeResponse();

    await listNotifications(makeRequest("user-1"), res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      message: "Erro ao buscar notificações.",
    });
    expect(consoleSpy).toHaveBeenCalled();
  });

  test("valida identificador de notificação", async () => {
    const res = makeResponse();
    const req = {
      userId: "user-1",
      params: { id: undefined },
    } as unknown as AuthRequest;

    await readNotification(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(serviceMock.markNotificationAsRead).not.toHaveBeenCalled();
  });

  test("retorna 404 quando a notificação não pode ser marcada como lida", async () => {
    serviceMock.markNotificationAsRead.mockResolvedValue({ count: 0 });
    const res = makeResponse();

    await readNotification(makeRequest("user-1", "n-1"), res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      message: "Notificação não encontrada ou já lida.",
    });
  });

  test("marca notificação como lida", async () => {
    serviceMock.markNotificationAsRead.mockResolvedValue({ count: 1 });
    const res = makeResponse();

    await readNotification(makeRequest("user-1", "n-1"), res);

    expect(serviceMock.markNotificationAsRead).toHaveBeenCalledWith("n-1", "user-1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: "Notificação marcada como lida.",
    });
  });

  test("retorna 401 ao marcar todas sem usuário autenticado", async () => {
    const res = makeResponse();
    await readAllNotifications(makeRequest(), res);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("marca todas as notificações do usuário como lidas", async () => {
    serviceMock.markAllNotificationsAsRead.mockResolvedValue({ count: 2 });
    const res = makeResponse();

    await readAllNotifications(makeRequest("user-1"), res);

    expect(serviceMock.markAllNotificationsAsRead).toHaveBeenCalledWith("user-1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: "Todas as notificações foram marcadas como lidas.",
    });
  });

  test("retorna 500 quando falha ao marcar todas as notificações", async () => {
    serviceMock.markAllNotificationsAsRead.mockRejectedValue(new Error("database"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const res = makeResponse();

    await readAllNotifications(makeRequest("user-1"), res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      message: "Erro ao atualizar notificações.",
    });
    expect(consoleSpy).toHaveBeenCalled();
  });
});
