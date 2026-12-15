import {
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from "@jest/globals";
import { NotificationType } from "../../generated/prisma/client.js";

const prismaMock = {
  notification: {
    create: jest.fn<(...args: any[]) => Promise<any>>(),
    findMany: jest.fn<(...args: any[]) => Promise<any>>(),
    count: jest.fn<(...args: any[]) => Promise<any>>(),
    updateMany: jest.fn<(...args: any[]) => Promise<any>>(),
  },
};

jest.doMock("../config/prisma.js", () => ({ prisma: prismaMock }));

const {
  createNotification,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} = require("./notificationService.js") as typeof import("./notificationService.js");

describe("notificationService", () => {
  beforeEach(() => { jest.clearAllMocks(); });
  afterEach(() => { jest.restoreAllMocks(); });

  test("cria uma notificação com os dados informados", async () => {
    const notification = { id: "notification-1", title: "Depósito realizado" };
    prismaMock.notification.create.mockResolvedValue(notification);

    await expect(
      createNotification("user-1", "Depósito realizado", "Depósito confirmado", NotificationType.DEPOSIT),
    ).resolves.toEqual(notification);

    expect(prismaMock.notification.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        title: "Depósito realizado",
        message: "Depósito confirmado",
        type: NotificationType.DEPOSIT,
      },
    });
  });

  test("retorna notificações e quantidade de não lidas", async () => {
    const notifications = [{ id: "notification-1", readAt: null }];
    prismaMock.notification.findMany.mockResolvedValue(notifications);
    prismaMock.notification.count.mockResolvedValue(1);

    await expect(getNotifications("user-1")).resolves.toEqual({
      notifications,
      unreadCount: 1,
    });

    expect(prismaMock.notification.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      orderBy: { createdAt: "desc" },
    });
    expect(prismaMock.notification.count).toHaveBeenCalledWith({
      where: { userId: "user-1", readAt: null },
    });
  });

  test("marca uma notificação específica como lida somente para o usuário", async () => {
    prismaMock.notification.updateMany.mockResolvedValue({ count: 1 });

    await expect(markNotificationAsRead("notification-1", "user-1")).resolves.toEqual({
      count: 1,
    });

    const [query] = prismaMock.notification.updateMany.mock.calls[0] as unknown as [
      { where: Record<string, unknown>; data: { readAt: Date } },
    ];
    expect(query.where).toEqual({
      id: "notification-1",
      userId: "user-1",
      readAt: null,
    });
    expect(query.data.readAt).toBeInstanceOf(Date);
  });

  test("marca todas as notificações não lidas do usuário", async () => {
    prismaMock.notification.updateMany.mockResolvedValue({ count: 3 });

    await expect(markAllNotificationsAsRead("user-1")).resolves.toEqual({
      count: 3,
    });

    const [query] = prismaMock.notification.updateMany.mock.calls[0] as unknown as [
      { where: Record<string, unknown>; data: { readAt: Date } },
    ];
    expect(query.where).toEqual({ userId: "user-1", readAt: null });
    expect(query.data.readAt).toBeInstanceOf(Date);
  });
});
