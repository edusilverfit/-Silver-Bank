import { describe, expect, jest, test } from "@jest/globals";
import type { Response } from "express";
import { sendKnownError } from "./httpErrors.js";

describe("sendKnownError", () => {
  test("envia o status e a mensagem do erro conhecido", () => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const response = { status } as unknown as Response;

    const handled = sendKnownError(response, new Error("INSUFFICIENT_BALANCE"), {
      INSUFFICIENT_BALANCE: { status: 409, message: "Saldo insuficiente." },
    });

    expect(handled).toBe(true);
    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({ success: false, message: "Saldo insuficiente." });
  });

  test("retorna false para erro desconhecido", () => {
    const response = { status: jest.fn() } as unknown as Response;
    expect(sendKnownError(response, new Error("UNKNOWN"), {})).toBe(false);
    expect(response.status).not.toHaveBeenCalled();
  });

  test("retorna false quando o valor não é uma instância de Error", () => {
    const response = { status: jest.fn() } as unknown as Response;
    expect(sendKnownError(response, "UNKNOWN", {})).toBe(false);
    expect(response.status).not.toHaveBeenCalled();
  });
});
