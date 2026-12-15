import {
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";
import { SecurityActivityType } from "../../generated/prisma/client.js";

const prismaMock = {
  securityActivity: {
    create: jest.fn<(...args: any[]) => Promise<any>>(),
    findMany: jest.fn<(...args: any[]) => Promise<any>>(),
  },
};

jest.doMock("../config/prisma.js", () => ({ prisma: prismaMock }));

const {
  createSecurityActivity,
  getSecurityActivities,
} = require("./securityActivityService.js") as typeof import("./securityActivityService.js");

describe("securityActivityService", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  test("registra uma atividade de segurança", async () => {
    const activity = { id: "activity-1", type: SecurityActivityType.LOGIN };
    prismaMock.securityActivity.create.mockResolvedValue(activity);

    await expect(
      createSecurityActivity("user-1", SecurityActivityType.LOGIN, "Login realizado"),
    ).resolves.toEqual(activity);

    expect(prismaMock.securityActivity.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        type: SecurityActivityType.LOGIN,
        description: "Login realizado",
      },
    });
  });

  test("lista atividades do usuário em ordem decrescente de data", async () => {
    const activities = [{ id: "activity-1" }, { id: "activity-2" }];
    prismaMock.securityActivity.findMany.mockResolvedValue(activities);

    await expect(getSecurityActivities("user-1")).resolves.toEqual(activities);

    expect(prismaMock.securityActivity.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      orderBy: { createdAt: "desc" },
    });
  });
});
