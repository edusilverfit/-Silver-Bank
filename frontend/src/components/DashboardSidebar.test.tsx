import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DashboardSidebar from "./DashboardSidebar";
import type { User } from "../types/dashboard";

const user: User = {
  id: "user-1",
  name: "Cliente Silver",
  email: "cliente@example.com",
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("DashboardSidebar", () => {
  it("renders the brand, navigation items and user identity", () => {
    render(
      <DashboardSidebar
        activePage="overview"
        user={user}
        onPageChange={vi.fn()}
        onLogout={vi.fn()}
      />,
    );

    expect(screen.getByText("SILVER BANK")).toBeInTheDocument();
    expect(screen.getByText("Cliente Silver")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Navegação principal" })).toBeInTheDocument();

    for (const label of [
      "Visão Geral",
      "Operações",
      "Transferências",
      "Pix e Chaves",
      "Extrato",
      "Meu Perfil",
      "Segurança",
      "Sobre o SilverBank",
    ]) {
      expect(screen.getByRole("button", { name: label })).toBeInTheDocument();
    }
  });

  it("marks the active page and delegates navigation changes", () => {
    const onPageChange = vi.fn();

    render(
      <DashboardSidebar
        activePage="statement"
        user={user}
        onPageChange={onPageChange}
        onLogout={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Extrato" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Visão Geral" })).not.toHaveAttribute("aria-current");

    fireEvent.click(screen.getByRole("button", { name: "Transferências" }));

    expect(onPageChange).toHaveBeenCalledWith("transfers");
  });

  it("shows a fallback identity when there is no user", () => {
    render(
      <DashboardSidebar
        activePage="overview"
        user={null}
        onPageChange={vi.fn()}
        onLogout={vi.fn()}
      />,
    );

    expect(screen.getByText("Usuário")).toBeInTheDocument();
  });

  it("delegates logout", () => {
    const onLogout = vi.fn();

    render(
      <DashboardSidebar
        activePage="overview"
        user={user}
        onPageChange={vi.fn()}
        onLogout={onLogout}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Sair da conta" }));

    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
