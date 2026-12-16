import express from "express";
import request from "supertest";
import { afterEach, describe, expect, jest, test } from "@jest/globals";
import { requestLogger } from "./requestLogger.js";

describe("requestLogger", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("adiciona request id e registra metadados sem dados da requisição", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    const app = express();

    app.use(requestLogger);
    app.post("/events/:eventId", (_req, res) => {
      res.status(201).json({ success: true });
    });

    const response = await request(app)
      .post("/events/123?access_token=should-not-be-logged")
      .send({ password: "should-not-be-logged" });

    expect(response.status).toBe(201);
    expect(response.headers["x-request-id"]).toEqual(expect.any(String));
    expect(response.headers["x-request-id"]).toMatch(
      /^[0-9a-f-]{36}$/i,
    );

    const loggedEntry = JSON.parse(logSpy.mock.calls[0][0] as string);
    expect(loggedEntry).toMatchObject({
      level: "info",
      event: "http.request",
      method: "POST",
      path: "/events/123",
      statusCode: 201,
      requestId: response.headers["x-request-id"],
    });
    expect(loggedEntry.durationMs).toEqual(expect.any(Number));
    expect(JSON.stringify(loggedEntry)).not.toContain("should-not-be-logged");
    expect(JSON.stringify(loggedEntry)).not.toContain("access_token");
  });

  test("registra respostas 4xx como warning", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const app = express();

    app.use(requestLogger);
    app.get("/missing", (_req, res) => {
      res.status(404).end();
    });

    await request(app).get("/missing");

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(JSON.parse(warnSpy.mock.calls[0][0] as string)).toMatchObject({
      level: "warn",
      statusCode: 404,
      event: "http.request",
    });
  });

  test("registra respostas 5xx como error", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const app = express();

    app.use(requestLogger);
    app.get("/failure", (_req, res) => {
      res.status(503).end();
    });

    await request(app).get("/failure");

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(JSON.parse(errorSpy.mock.calls[0][0] as string)).toMatchObject({
      level: "error",
      statusCode: 503,
      event: "http.request",
    });
  });
});
