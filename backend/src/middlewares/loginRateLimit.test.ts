import express from "express";
import request from "supertest";
import { describe, expect, test } from "@jest/globals";
import { createLoginLimiter } from "./loginRateLimit.js";

function createApp() {
  const app = express();
  app.post("/login", createLoginLimiter(), (_req, res) => {
    res.status(200).json({ success: true });
  });
  return app;
}

describe("loginRateLimit", () => {
  test("permite até cinco requisições dentro da janela", async () => {
    const app = createApp();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app).post("/login");
      expect(response.status).toBe(200);
    }
  });

  test("bloqueia a sexta requisição com HTTP 429", async () => {
    const app = createApp();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app).post("/login");
    }

    const response = await request(app).post("/login");

    expect(response.status).toBe(429);
    expect(response.body).toEqual({
      success: false,
      message: "Muitas tentativas de login. Aguarde 15 minutos e tente novamente.",
    });
    expect(response.headers["ratelimit"]).toBeDefined();
  });
});
