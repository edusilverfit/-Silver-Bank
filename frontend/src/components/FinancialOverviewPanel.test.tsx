import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import FinancialOverviewPanel from "./FinancialOverviewPanel";

vi.mock("recharts", () => {
  const Container = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  const Empty = () => null;
  return { ResponsiveContainer: Container, BarChart: Container, PieChart: Container,
    Bar: Empty, CartesianGrid: Empty, Cell: Empty, Pie: Empty, Tooltip: Empty, XAxis: Empty, YAxis: Empty };
});

const virtualCard = {
  id: "card-1", lastFour: "1234", holderName: "Cliente Silver",
  expiryMonth: 5, expiryYear: 2030, status: "ACTIVE" as const,
  createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z",
};
const baseProps = {
  accountBalance: "1500.00", accountNumber: "12345678",
  financialSummary: { income: 2500, expenses: 1000 },
  virtualCard: null, virtualCardLoading: false, virtualCardError: "",
  virtualCardActionLoading: false, virtualCardMessage: "",
  onToggleVirtualCard: vi.fn(),
};

describe("FinancialOverviewPanel", () => {
  it("renders balance, account and financial summaries", () => {
    render(<FinancialOverviewPanel {...baseProps} />);
    expect(screen.getByText("Saldo disponível")).toBeInTheDocument();
    expect(screen.getByText(/1\.500,00/)).toBeInTheDocument();
    expect(screen.getByText("Conta: 12345678")).toBeInTheDocument();
    expect(screen.getByText("Total de entradas")).toBeInTheDocument();
    expect(screen.getByText("Total de saídas")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Entradas x Saídas" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Distribuição financeira" })).toBeInTheDocument();
  });

  it("shows virtual card loading and then delegates its action", () => {
    const onToggleVirtualCard = vi.fn();
    const { rerender } = render(<FinancialOverviewPanel {...baseProps}
      virtualCardLoading onToggleVirtualCard={onToggleVirtualCard} />);
    expect(screen.getByText("Carregando cartão virtual...")).toBeInTheDocument();
    rerender(<FinancialOverviewPanel {...baseProps} virtualCard={virtualCard}
      virtualCardMessage="Cartão atualizado." onToggleVirtualCard={onToggleVirtualCard} />);
    fireEvent.click(screen.getByRole("button", { name: "Bloquear cartão" }));
    expect(onToggleVirtualCard).toHaveBeenCalledOnce();
    expect(screen.getByText("Cartão atualizado.")).toBeInTheDocument();
  });

  it("disables card action while loading and exposes card errors", () => {
    render(<FinancialOverviewPanel {...baseProps} virtualCard={virtualCard}
      virtualCardActionLoading virtualCardError="Falha ao bloquear." />);
    expect(screen.getByRole("button", { name: "Atualizando..." })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Falha ao bloquear.");
  });

  it("shows an error when the virtual card is unavailable", () => {
    render(<FinancialOverviewPanel {...baseProps} virtualCardError="Falha ao carregar cartão." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Falha ao carregar cartão.");
  });
});
