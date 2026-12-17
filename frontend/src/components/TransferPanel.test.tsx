import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TransferPanel from "./TransferPanel";

describe("TransferPanel", () => {
  it("renders fields and delegates input changes", () => {
    const onAccountChange = vi.fn();
    const onAmountChange = vi.fn();
    render(
      <TransferPanel account="12345678" amount="50" loading={false} message="" error=""
        onAccountChange={onAccountChange} onAmountChange={onAmountChange} onTransfer={vi.fn()} />,
    );
    expect(screen.getByRole("heading", { name: "Transferência bancária" })).toBeInTheDocument();
    expect(screen.getByLabelText("Número da conta de destino")).toHaveValue("12345678");
    expect(screen.getByLabelText("Valor da transferência")).toHaveValue(50);
    fireEvent.change(screen.getByLabelText("Número da conta de destino"), { target: { value: "87654321" } });
    fireEvent.change(screen.getByLabelText("Valor da transferência"), { target: { value: "75" } });
    expect(onAccountChange).toHaveBeenCalledWith("87654321");
    expect(onAmountChange).toHaveBeenCalledWith("75");
  });

  it("delegates transfer submission", () => {
    const onTransfer = vi.fn();
    render(<TransferPanel account="" amount="" loading={false} message="" error=""
      onAccountChange={vi.fn()} onAmountChange={vi.fn()} onTransfer={onTransfer} />);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar transferência" }));
    expect(onTransfer).toHaveBeenCalledOnce();
  });

  it("disables submission while loading", () => {
    render(<TransferPanel account="" amount="" loading message="" error=""
      onAccountChange={vi.fn()} onAmountChange={vi.fn()} onTransfer={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Transferindo..." })).toBeDisabled();
  });

  it("renders success and accessible error feedback", () => {
    render(<TransferPanel account="" amount="" loading={false} message="Transferência concluída."
      error="Saldo insuficiente." onAccountChange={vi.fn()} onAmountChange={vi.fn()} onTransfer={vi.fn()} />);
    expect(screen.getByText("Transferência concluída.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Saldo insuficiente.");
  });
});
