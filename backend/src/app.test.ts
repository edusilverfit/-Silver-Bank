import express from "express";
import request from "supertest";
import { describe, expect, test, jest } from "@jest/globals";

const healthRouter = express.Router();
healthRouter.get("/", (_req, res) => {
  res.status(200).json({ success: true, status: "online" });
});

const authRouter = express.Router();
authRouter.post("/echo", (req, res) => {
  res.status(200).json({ received: req.body });
});

jest.doMock("./routes/healthRoutes.js", () => ({ __esModule: true, default: healthRouter }));
jest.doMock("./routes/databaseRoutes.js", () => ({ __esModule: true, default: express.Router() }));
jest.doMock("./routes/authRoutes.js", () => ({ __esModule: true, default: authRouter }));
jest.doMock("./routes/accountRoutes.js", () => ({ __esModule: true, default: express.Router() }));
jest.doMock("./routes/notificationRoutes.js", () => ({ __esModule: true, default: express.Router() }));
jest.doMock("./routes/securityActivityRoutes.js", () => ({ __esModule: true, default: express.Router() }));
jest.doMock("./routes/virtualCardRoutes.js", () => ({ __esModule: true, default: express.Router() }));
jest.doMock("express-rate-limit", () => ({
  __esModule: true,
  rateLimit: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

const app = require("./app.js").default as express.Express;

describe("Express application", () => {
  test("aplica cabeçalhos HTTP de segurança", async () => {
    const response = await request(app).get("/api/health");

    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("DENY");
    expect(response.headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(response.headers["permissions-policy"]).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
  });

  test("confia em um proxy reverso para identificar o IP real do cliente", () => {
    expect(app.get("trust proxy")).toBe(1);
  });

  test("monta a rota de saúde", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, status: "online" });
  });

  test("processa JSON e monta as rotas de autenticação", async () => {
    const payload = { email: "cliente@example.com" };
    const response = await request(app)
      .post("/api/auth/echo")
      .send(payload)
      .set("Content-Type", "application/json");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ received: payload });
  });

  test("permite origem frontend cadastrada no CORS", async () => {
    const response = await request(app)
      .get("/api/health")
      .set("Origin", "https://frontend-eduardo-akere.vercel.app");

    expect(response.headers["access-control-allow-origin"]).toBe(
      "https://frontend-eduardo-akere.vercel.app",
    );
  });
});
