import express, { type Response } from "express";
import request from "supertest";
import { expect, jest, test } from "@jest/globals";

const controllerMocks = {
  getVirtualCard: jest.fn((_req: unknown, res: Response) => res.status(200).json({ route: "get" })),
  blockCard: jest.fn((_req: unknown, res: Response) => res.status(200).json({ route: "block" })),
  unblockCard: jest.fn((_req: unknown, res: Response) => res.status(200).json({ route: "unblock" })),
};

jest.doMock("../middlewares/authMiddleware.js", () => ({
  authMiddleware: (_req: unknown, _res: unknown, next: () => void) => next(),
}));
jest.doMock("../controllers/VirtualCardController.js", () => controllerMocks);

const virtualCardRoutes = require("./virtualCardRoutes.js").default as typeof import("./virtualCardRoutes.js").default;

test("virtualCardRoutes encaminha consulta, bloqueio e desbloqueio", async () => {
  const app = express();
  app.use("/", virtualCardRoutes);

  expect((await request(app).get("/")).body).toEqual({ route: "get" });
  expect((await request(app).patch("/block")).body).toEqual({ route: "block" });
  expect((await request(app).patch("/unblock")).body).toEqual({ route: "unblock" });

  expect(controllerMocks.getVirtualCard).toHaveBeenCalled();
  expect(controllerMocks.blockCard).toHaveBeenCalled();
  expect(controllerMocks.unblockCard).toHaveBeenCalled();
});
