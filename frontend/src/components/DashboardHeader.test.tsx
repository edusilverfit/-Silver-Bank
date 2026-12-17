import type { ComponentProps } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DashboardHeader from "./DashboardHeader";
import type { Notification, User } from "../types/dashboard";

const user: User = {
  id: "user-1",
  name: "Cliente Silver",
  email: "cliente@example.com",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const notification: Notification = {
  id: "notification-1",
  title: "Depósito realizado",
  message: "Seu depósito foi concluído.",
  type: "DEPOSIT",
  readAt: null,
  createdAt: "2026-12-15T10:00:00.000Z",
};

function renderHeader(overrides: Partial<ComponentProps<typeof DashboardHeader>> = {}) {
  const props = {
    user,
    notifications: [notification],
    unreadCount: 1,
    notificationOpen: false,
    notificationLoading: false,
    notificationError: "",
    onToggleNotifications: vi.fn(),
    onReadNotification: vi.fn().mockResolvedValue(undefined),
    onReadAllNotifications: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };

  return { ...render(<DashboardHeader {...props} />), props };
}

describe("DashboardHeader", () => {
  it("renders the user and unread notification count", () => {
    renderHeader();

    expect(screen.getByText("SILVER BANK")).toBeInTheDocument();
    expect(screen.getByText("Cliente Silver")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Notificações, 1 não lidas" })).toBeInTheDocument();
  });

  it("toggles the notification panel", () => {
    const { props } = renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "Notificações, 1 não lidas" }));

    expect(props.onToggleNotifications).toHaveBeenCalledTimes(1);
  });

  it("renders notifications and delegates read actions", () => {
    const { props } = renderHeader({ notificationOpen: true });

    expect(screen.getByText("Depósito realizado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Marcar todas como lidas/ }));
    fireEvent.click(screen.getByRole("button", { name: /Depósito realizado/ }));

    expect(props.onReadAllNotifications).toHaveBeenCalledTimes(1);
    expect(props.onReadNotification).toHaveBeenCalledWith(notification);
  });

  it("shows loading and error feedback and disables bulk action", () => {
    renderHeader({
      notificationOpen: true,
      notificationLoading: true,
      notificationError: "Falha ao carregar notificações.",
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Falha ao carregar notificações.");
    expect(screen.getByText("Carregando...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Marcar todas como lidas" })).toBeDisabled();
  });

  it("caps the unread badge at 99+", () => {
    renderHeader({ unreadCount: 120 });

    expect(screen.getByText("99+")).toBeInTheDocument();
  });
});
