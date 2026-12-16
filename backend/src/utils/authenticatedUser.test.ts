import type { Response } from "express";
import { describe, expect, jest, test } from "@jest/globals";
import { getAuthenticatedUserId } from "./authenticatedUser.js";

function makeResponse() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  } as unknown as Response;
}

describe("getAuthenticatedUserId", () => {
  test("retorna o identificador quando o usuário está autenticado", () => {
    const res = makeResponse();

    expect(getAuthenticatedUserId({ userId: "user-1" }, res)).toBe("user-1");
    expect(res.status).not.toHaveBeenCalled();
  });

  test("responde 401 quando não existe usuário autenticado", () => {
    const res = makeResponse();

    expect(getAuthenticatedUserId({}, res)).toBeNull();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Usuário não autenticado.",
    });
  });
});
