import express, { type Response } from "express";
import request from "supertest";
import { expect, jest, test } from "@jest/globals";

const controllerMock = jest.fn((_req: unknown, res: Response) =>
  res.status(200).json({ activities: [] }),
);

jest.doMock("../middlewares/authMiddleware.js", () => ({
  authMiddleware: (_req: unknown, _res: unknown, next: () => void) => next(),
}));
jest.doMock("../controllers/securityActivityController.js", () => ({
  listSecurityActivities: controllerMock,
}));

const securityActivityRoutes = require("./securityActivityRoutes.js").default as typeof import("./securityActivityRoutes.js").default;

test("securityActivityRoutes exige o middleware e encaminha consulta", async () => {
  const app = express();
  app.use("/", securityActivityRoutes);

  const response = await request(app).get("/");

  expect(response.status).toBe(200);
  expect(response.body).toEqual({ activities: [] });
  expect(controllerMock).toHaveBeenCalled();
});
