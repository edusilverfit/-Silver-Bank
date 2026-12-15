import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import Dashboard from "./Dashboard";
import { apiRequest } from "../services/api";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

vi.mock("recharts", () => {
  const Container = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  const Empty = () => null;

  return {
    ResponsiveContainer: Container,
    BarChart: Container,
    PieChart: Container,
    Bar: Empty,
    CartesianGrid: Empty,
    Cell: Empty,
    Pie: Empty,
    Tooltip: Empty,
    XAxis: Empty,
    YAxis: Empty,
  };
});

const mockedApiRequest = vi.mocked(apiRequest);

const account = {
  id: "account-1",
  accountNumber: "12345678",
  balance: "1500.00",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const user = {
  id: "user-1",
  name: "Cliente Silver",
  email: "cliente@example.com",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const notification = {
  id: "notification-1",
  title: "Depósito realizado",
  message: "Seu depósito foi concluído.",
  type: "DEPOSIT",
  readAt: null,
  createdAt: "2026-12-15T10:00:00.000Z",
};

const activeCard = {
  id: "card-1",
  lastFour: "1234",
  holderName: "Cliente Silver",
  expiryMonth: 5,
  expiryYear: 2030,
  status: "ACTIVE" as const,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("Dashboard", () => {
  let currentCard: Omit<typeof activeCard, "status"> & { status: "ACTIVE" | "BLOCKED" };

  beforeEach(() => {
    localStorage.setItem("silver_token", "test-token");
    currentCard = { ...activeCard };
    mockedApiRequest.mockReset();
    mockedApiRequest.mockImplementation(async (path: string) => {
      if (path === "/accounts") return { account };
      if (path.startsWith("/accounts/statement")) {
        return {
          transactions: [],
          pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
        };
      }
      if (path === "/accounts/pix-keys") return { pixKeys: [] };
      if (path === "/auth/me") return { user };
      if (path === "/notifications") {
        return { notifications: [notification], unreadCount: 1 };
      }
      if (path === "/virtual-card") return { card: currentCard };
      if (path === "/security-activities") return { activities: [] };
      if (path === "/virtual-card/block") {
        currentCard = { ...activeCard, status: "BLOCKED" };
        return { card: currentCard };
      }
      if (path.startsWith("/notifications/")) return {};
      return {};
    });
  });

  test("carrega e apresenta dados da conta e do cliente", async () => {
    render(<Dashboard onLogout={vi.fn()} />);

    expect(await screen.findByText("Visão geral")).toBeInTheDocument();
    expect(screen.getAllByText("Cliente Silver").length).toBeGreaterThan(0);
    expect(screen.getByText(/12345678/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bloquear cartão" })).toBeInTheDocument();
  });

  test("bloqueia cartão virtual e apresenta confirmação", async () => {
    render(<Dashboard onLogout={vi.fn()} />);

    const blockButton = await screen.findByRole("button", { name: "Bloquear cartão" });
    fireEvent.click(blockButton);

    expect(await screen.findByText("Cartão virtual bloqueado com sucesso.")).toBeInTheDocument();
    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/virtual-card/block",
      { method: "PATCH" },
      "test-token",
    );
    expect(await screen.findByRole("button", { name: "Desbloquear cartão" })).toBeInTheDocument();
  });

  test("abre notificações e marca uma notificação como lida", async () => {
    render(<Dashboard onLogout={vi.fn()} />);

    fireEvent.click(await screen.findByRole("button", { name: "Notificações, 1 não lidas" }));

    expect(await screen.findByText("Depósito realizado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Depósito realizado/ }));

    await waitFor(() => {
      expect(mockedApiRequest).toHaveBeenCalledWith(
        "/notifications/notification-1/read",
        { method: "PATCH" },
        "test-token",
      );
    });
  });

  test("aciona logout a partir do dashboard", async () => {
    const onLogout = vi.fn();
    render(<Dashboard onLogout={onLogout} />);

    fireEvent.click(await screen.findByRole("button", { name: "Sair da conta" }));

    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
