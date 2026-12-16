import express from "express";
import request from "supertest";
import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { errorHandler } from "./errorHandler.js";
import { requestLogger } from "./requestLogger.js";

describe("errorHandler", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("registra erro interno e retorna resposta segura com request id", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const app = express();

    app.use(requestLogger);
    app.get("/failure", () => {
      throw new Error("database connection details");
    });
    app.use(errorHandler);

    const response = await request(app).get("/failure");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "Erro interno do servidor.",
      requestId: response.headers["x-request-id"],
    });
    expect(response.headers["x-request-id"]).toEqual(expect.any(String));

    const loggedError = JSON.parse(errorSpy.mock.calls[0][0] as string);
    expect(loggedError).toMatchObject({
      level: "error",
      event: "http.unhandled_error",
      requestId: response.headers["x-request-id"],
      error: {
        name: "Error",
        message: "database connection details",
      },
    });
    expect(response.text).not.toContain("database connection details");
  });

  test("encaminha erro quando os headers já foram enviados", () => {
    const next = jest.fn();
    const res = {
      getHeader: jest.fn().mockReturnValue("request-123"),
      headersSent: true,
    } as unknown as express.Response;
    const req = {} as express.Request;
    const error = new Error("late failure");
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    errorHandler(error, req, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });
});
