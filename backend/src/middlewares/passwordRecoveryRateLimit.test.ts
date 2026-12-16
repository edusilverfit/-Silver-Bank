import express from "express";
import request from "supertest";
import { describe, expect, test } from "@jest/globals";
import {
  createForgotPasswordLimiter,
  createResetPasswordLimiter,
} from "./passwordRecoveryRateLimit.js";

describe("passwordRecoveryRateLimit", () => {
  test("permite até três solicitações de recuperação dentro da janela", async () => {
    const app = express();
    app.post("/forgot-password", createForgotPasswordLimiter(), (_req, res) => {
      res.status(200).json({ success: true });
    });

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await request(app).post("/forgot-password");
      expect(response.status).toBe(200);
    }
  });

  test("bloqueia a quarta solicitação de recuperação com HTTP 429", async () => {
    const app = express();
    app.post("/forgot-password", createForgotPasswordLimiter(), (_req, res) => {
      res.status(200).json({ success: true });
    });

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await request(app).post("/forgot-password");
    }

    const response = await request(app).post("/forgot-password");

    expect(response.status).toBe(429);
    expect(response.body).toEqual({
      success: false,
      message: "Muitas tentativas de recuperação de senha. Aguarde 15 minutos e tente novamente.",
    });
    expect(response.headers["ratelimit"]).toBeDefined();
  });

  test("permite até cinco tentativas de redefinição dentro da janela", async () => {
    const app = express();
    app.post("/reset-password", createResetPasswordLimiter(), (_req, res) => {
      res.status(200).json({ success: true });
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app).post("/reset-password");
      expect(response.status).toBe(200);
    }
  });

  test("bloqueia a sexta tentativa de redefinição com HTTP 429", async () => {
    const app = express();
    app.post("/reset-password", createResetPasswordLimiter(), (_req, res) => {
      res.status(200).json({ success: true });
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app).post("/reset-password");
    }

    const response = await request(app).post("/reset-password");

    expect(response.status).toBe(429);
    expect(response.body).toEqual({
      success: false,
      message: "Muitas tentativas de recuperação de senha. Aguarde 15 minutos e tente novamente.",
    });
    expect(response.headers["ratelimit"]).toBeDefined();
  });
});
