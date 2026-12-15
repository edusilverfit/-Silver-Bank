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
  getOrCreateVirtualCards: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  blockVirtualCard: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  unblockVirtualCard: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
};

jest.doMock("../services/virtualCardService.js", () => serviceMock);

const {
  getVirtualCard,
  blockCard,
  unblockCard,
} = require("./VirtualCardController.js") as typeof import("./VirtualCardController.js");

function makeRequest(userId?: string) {
  return { userId } as unknown as AuthRequest;
}

function makeResponse() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
}

describe("VirtualCardController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("retorna 401 ao consultar cartões sem autenticação", async () => {
    const res = makeResponse();
    await getVirtualCard(makeRequest(), res);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("retorna cartão de débito e lista completa de cartões", async () => {
    const debit = { id: "debit-1", modality: "DEBIT" };
    const prepaid = { id: "prepaid-1", modality: "PREPAID" };
    serviceMock.getOrCreateVirtualCards.mockResolvedValue([debit, prepaid]);
    const res = makeResponse();

    await getVirtualCard(makeRequest("user-1"), res);

    expect(serviceMock.getOrCreateVirtualCards).toHaveBeenCalledWith("user-1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ card: debit, cards: [debit, prepaid] });
  });

  test("retorna 500 quando falha ao consultar cartões", async () => {
    serviceMock.getOrCreateVirtualCards.mockRejectedValue(new Error("database"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const res = makeResponse();

    await getVirtualCard(makeRequest("user-1"), res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(consoleSpy).toHaveBeenCalled();
  });

  test("retorna 401 ao bloquear sem autenticação", async () => {
    const res = makeResponse();
    await blockCard(makeRequest(), res);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("bloqueia cartão do usuário", async () => {
    const card = { id: "debit-1", status: "BLOCKED" };
    serviceMock.blockVirtualCard.mockResolvedValue(card);
    const res = makeResponse();

    await blockCard(makeRequest("user-1"), res);

    expect(serviceMock.blockVirtualCard).toHaveBeenCalledWith("user-1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: "Cartão virtual bloqueado com sucesso.",
      card,
    });
  });

  test("retorna 500 quando falha ao bloquear cartão", async () => {
    serviceMock.blockVirtualCard.mockRejectedValue(new Error("database"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const res = makeResponse();

    await blockCard(makeRequest("user-1"), res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(consoleSpy).toHaveBeenCalled();
  });

  test("retorna 401 ao desbloquear sem autenticação", async () => {
    const res = makeResponse();
    await unblockCard(makeRequest(), res);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("desbloqueia cartão do usuário", async () => {
    const card = { id: "debit-1", status: "ACTIVE" };
    serviceMock.unblockVirtualCard.mockResolvedValue(card);
    const res = makeResponse();

    await unblockCard(makeRequest("user-1"), res);

    expect(serviceMock.unblockVirtualCard).toHaveBeenCalledWith("user-1");
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      message: "Cartão virtual desbloqueado com sucesso.",
      card,
    });
  });

  test("retorna 500 quando falha ao desbloquear cartão", async () => {
    serviceMock.unblockVirtualCard.mockRejectedValue(new Error("database"));
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const res = makeResponse();

    await unblockCard(makeRequest("user-1"), res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(consoleSpy).toHaveBeenCalled();
  });
});
