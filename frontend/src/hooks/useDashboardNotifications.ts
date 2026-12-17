import { useState } from "react";
import { apiRequest } from "../services/api";
import type { Notification } from "../types/dashboard";

interface UseDashboardNotificationsResult {
  notifications: Notification[];
  unreadCount: number;
  notificationOpen: boolean;
  notificationLoading: boolean;
  notificationError: string;
  loadNotifications: () => Promise<void>;
  handleReadNotification: (notification: Notification) => Promise<void>;
  handleReadAllNotifications: () => Promise<void>;
  handleToggleNotifications: () => void;
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useDashboardNotifications(): UseDashboardNotificationsResult {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  async function loadNotifications(): Promise<void> {
    setNotificationError("");
    setNotificationLoading(true);

    try {
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      const result = await apiRequest("/notifications", {}, token);
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
    } catch (error) {
      setNotificationError(
        getErrorMessage(error, "Não foi possível carregar as notificações."),
      );
    } finally {
      setNotificationLoading(false);
    }
  }

  async function handleReadNotification(notification: Notification): Promise<void> {
    if (notification.readAt) {
      return;
    }

    setNotificationError("");
    setNotificationLoading(true);

    try {
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      await apiRequest(
        `/notifications/${encodeURIComponent(notification.id)}/read`,
        { method: "PATCH" },
        token,
      );

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, readAt: new Date().toISOString() }
            : item,
        ),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      setNotificationError(
        getErrorMessage(error, "Não foi possível marcar a notificação como lida."),
      );
    } finally {
      setNotificationLoading(false);
    }
  }

  async function handleReadAllNotifications(): Promise<void> {
    setNotificationError("");
    setNotificationLoading(true);

    try {
      const token = localStorage.getItem("silver_token");

      if (!token) {
        throw new Error("Sessão expirada. Faça login novamente.");
      }

      await apiRequest(
        "/notifications/read-all",
        { method: "PATCH" },
        token,
      );

      const readAt = new Date().toISOString();
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, readAt })),
      );
      setUnreadCount(0);
    } catch (error) {
      setNotificationError(
        getErrorMessage(error, "Não foi possível marcar todas as notificações como lidas."),
      );
    } finally {
      setNotificationLoading(false);
    }
  }

  function handleToggleNotifications(): void {
    const opening = !notificationOpen;
    setNotificationOpen(opening);

    if (opening) {
      void loadNotifications();
    }
  }

  return {
    notifications,
    unreadCount,
    notificationOpen,
    notificationLoading,
    notificationError,
    loadNotifications,
    handleReadNotification,
    handleReadAllNotifications,
    handleToggleNotifications,
  };
}
