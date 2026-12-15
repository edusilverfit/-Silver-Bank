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
  getSecurityActivities: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
};

jest.doMock("../services/securityActivityService.js", () => serviceMock);

const { listSecurityActivities } = require("./securityActivityController.js") as typeof import("./securityActivityController.js");

function makeRequest(userId?: string) {
  return { userId } as unknown as AuthRequest;
}

function makeResponse() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
}

describe("securityActivityController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("retorna 401 sem usuário autenticado", async () => {
    const res = makeResponse();
    await listSecurityActivities(makeRequest(), res);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Usuário não autenticado.",
    });
  });

  test("retorna atividades do usuário", async () => {
    const activities = [{ id: "activity-1" }];
    serviceMock.getSecurityActivities.mockResolvedValue(activities);
    const res = makeResponse();

    await listSecurityActivities(makeRequest("user-1"), res);

    expect(serviceMock.getSecurityActivities).toHaveBeenCalledWith("user-1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ activities });
  });

  test("retorna 500 quando a consulta falha", async () => {
    serviceMock.getSecurityActivities.mockRejectedValue(new Error("database"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const res = makeResponse();

    await listSecurityActivities(makeRequest("user-1"), res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      message: "Erro ao consultar o histórico de segurança.",
    });
    expect(consoleSpy).toHaveBeenCalled();
  });
});
