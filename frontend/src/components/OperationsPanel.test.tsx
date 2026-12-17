import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import OperationsPanel from "./OperationsPanel";

describe("OperationsPanel", () => {
  it("renders the form and delegates amount changes", () => {
    const onAmountChange = vi.fn();
    render(<OperationsPanel amount="25" loading={false} message="" error=""
      onAmountChange={onAmountChange} onOperation={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Operações bancárias" })).toBeInTheDocument();
    expect(screen.getByLabelText("Valor da operação")).toHaveValue(25);
    fireEvent.change(screen.getByLabelText("Valor da operação"), { target: { value: "40" } });
    expect(onAmountChange).toHaveBeenCalledWith("40");
  });

  it("delegates deposit and withdrawal actions", () => {
    const onOperation = vi.fn();
    render(<OperationsPanel amount="" loading={false} message="" error=""
      onAmountChange={vi.fn()} onOperation={onOperation} />);
    fireEvent.click(screen.getByRole("button", { name: "Depositar" }));
    fireEvent.click(screen.getByRole("button", { name: "Sacar" }));
    expect(onOperation).toHaveBeenNthCalledWith(1, "deposit");
    expect(onOperation).toHaveBeenNthCalledWith(2, "withdraw");
  });

  it("disables both actions while loading", () => {
    render(<OperationsPanel amount="10" loading message="" error=""
      onAmountChange={vi.fn()} onOperation={vi.fn()} />);
    expect(screen.getAllByRole("button", { name: "Processando..." })).toHaveLength(2);
    screen.getAllByRole("button").forEach((button) => expect(button).toBeDisabled());
  });

  it("renders success and accessible error feedback", () => {
    render(<OperationsPanel amount="" loading={false} message="Depósito realizado."
      error="Saldo insuficiente." onAmountChange={vi.fn()} onOperation={vi.fn()} />);
    expect(screen.getByText("Depósito realizado.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Saldo insuficiente.");
  });
});
