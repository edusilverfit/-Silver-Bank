import express from "express";
import request from "supertest";
import { describe, expect, test } from "@jest/globals";
import healthRoutes from "./healthRoutes.js";

describe("GET / health route", () => {
  test("retorna status online da API", async () => {
    const app = express();
    app.use("/", healthRoutes);

    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Silver Bank API funcionando!",
      status: "online",
    });
  });
});
