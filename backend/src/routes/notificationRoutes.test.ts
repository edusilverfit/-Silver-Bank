import express, { type Response } from "express";
import request from "supertest";
import { describe, expect, jest, test } from "@jest/globals";

const controllerMocks = {
  listNotifications: jest.fn((_req: unknown, res: Response) => res.status(200).json({ route: "list" })),
  readNotification: jest.fn((_req: unknown, res: Response) => res.status(200).json({ route: "read" })),
  readAllNotifications: jest.fn((_req: unknown, res: Response) => res.status(200).json({ route: "read-all" })),
};

jest.doMock("../middlewares/authMiddleware.js", () => ({
  authMiddleware: (_req: unknown, _res: unknown, next: () => void) => next(),
}));
jest.doMock("../controllers/notificationControllers.js", () => controllerMocks);

const notificationRoutes = require("./notificationRoutes.js").default as typeof import("./notificationRoutes.js").default;

test("notificationRoutes encaminha consulta e ações de leitura", async () => {
  const app = express();
  app.use("/", notificationRoutes);

  expect((await request(app).get("/")).body).toEqual({ route: "list" });
  expect((await request(app).patch("/read-all")).body).toEqual({ route: "read-all" });
  expect((await request(app).patch("/notification-1/read")).body).toEqual({ route: "read" });

  expect(controllerMocks.listNotifications).toHaveBeenCalled();
  expect(controllerMocks.readAllNotifications).toHaveBeenCalled();
  expect(controllerMocks.readNotification).toHaveBeenCalled();
});
