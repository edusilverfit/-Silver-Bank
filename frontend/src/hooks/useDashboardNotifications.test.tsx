import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import type { Notification } from "../types/dashboard";
import { useDashboardNotifications } from "./useDashboardNotifications";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

const notification: Notification = {
  id: "notification/1",
  title: "Transferência recebida",
  message: "Você recebeu uma transferência.",
  type: "TRANSACTION",
  readAt: null,
  createdAt: "2026-12-16T12:00:00.000Z",
};

describe("useDashboardNotifications", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("silver_token", "test-token");
  });

  it("loads notifications and unread count", async () => {
    mockedApiRequest.mockResolvedValueOnce({
      notifications: [notification],
      unreadCount: 1,
    });
    const { result } = renderHook(() => useDashboardNotifications());

    await act(async () => {
      await result.current.loadNotifications();
    });

    expect(mockedApiRequest).toHaveBeenCalledWith("/notifications", {}, "test-token");
    expect(result.current.notifications).toEqual([notification]);
    expect(result.current.unreadCount).toBe(1);
    expect(result.current.notificationLoading).toBe(false);
    expect(result.current.notificationError).toBe("");
  });

  it("marks one notification as read and decrements unread count", async () => {
    mockedApiRequest
      .mockResolvedValueOnce({ notifications: [notification], unreadCount: 1 })
      .mockResolvedValueOnce({});
    const { result } = renderHook(() => useDashboardNotifications());

    await act(async () => {
      await result.current.loadNotifications();
    });
    await act(async () => {
      await result.current.handleReadNotification(notification);
    });

    expect(mockedApiRequest).toHaveBeenLastCalledWith(
      "/notifications/notification%2F1/read",
      { method: "PATCH" },
      "test-token",
    );
    expect(result.current.notifications[0].readAt).toBeTruthy();
    expect(result.current.unreadCount).toBe(0);
  });

  it("does not send a request for an already-read notification", async () => {
    const readNotification = { ...notification, readAt: "2026-12-16T13:00:00.000Z" };
    const { result } = renderHook(() => useDashboardNotifications());

    await act(async () => {
      await result.current.handleReadNotification(readNotification);
    });

    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  it("marks all notifications as read", async () => {
    mockedApiRequest
      .mockResolvedValueOnce({ notifications: [notification], unreadCount: 1 })
      .mockResolvedValueOnce({});
    const { result } = renderHook(() => useDashboardNotifications());

    await act(async () => {
      await result.current.loadNotifications();
    });
    await act(async () => {
      await result.current.handleReadAllNotifications();
    });

    expect(mockedApiRequest).toHaveBeenLastCalledWith(
      "/notifications/read-all",
      { method: "PATCH" },
      "test-token",
    );
    expect(result.current.notifications[0].readAt).toBeTruthy();
    expect(result.current.unreadCount).toBe(0);
  });

  it("reports missing session without making an API request", async () => {
    localStorage.removeItem("silver_token");
    const { result } = renderHook(() => useDashboardNotifications());

    await act(async () => {
      await result.current.loadNotifications();
    });

    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.notificationError).toBe("Sessão expirada. Faça login novamente.");
    expect(result.current.notificationLoading).toBe(false);
  });

  it("exposes API errors when loading notifications fails", async () => {
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha nas notificações"));
    const { result } = renderHook(() => useDashboardNotifications());

    await act(async () => {
      await result.current.loadNotifications();
    });

    expect(result.current.notificationError).toBe("Falha nas notificações");
    expect(result.current.notificationLoading).toBe(false);
  });

  it("loads notifications when the panel is opened", async () => {
    mockedApiRequest.mockResolvedValueOnce({ notifications: [], unreadCount: 0 });
    const { result } = renderHook(() => useDashboardNotifications());

    await act(async () => {
      result.current.handleToggleNotifications();
    });

    expect(result.current.notificationOpen).toBe(true);
    expect(mockedApiRequest).toHaveBeenCalledWith("/notifications", {}, "test-token");
  });
});
