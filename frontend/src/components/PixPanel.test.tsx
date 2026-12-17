import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import PixPanel from "./PixPanel";

const baseProps = {
  pixKey: "", pixAmount: "", pixLoading: false, pixMessage: "", pixError: "",
  onPixKeyChange: vi.fn(), onPixAmountChange: vi.fn(), onPix: vi.fn(),
  pixKeys: [], newPixKey: "", pixKeyType: "EMAIL", pixKeyLoading: false,
  pixKeyMessage: "", pixKeyError: "", onNewPixKeyChange: vi.fn(),
  onPixKeyTypeChange: vi.fn(), onCreatePixKey: vi.fn(), onDeletePixKey: vi.fn(),
};

describe("PixPanel", () => {
  it("renders Pix payment and key management forms", () => {
    render(<PixPanel {...baseProps} />);
    expect(screen.getByRole("heading", { name: "Enviar Pix" })).toBeInTheDocument();
    expect(screen.getByLabelText("Chave Pix do destinatário")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Minhas chaves Pix" })).toBeInTheDocument();
    expect(screen.getByText("Você ainda não possui chaves Pix cadastradas.")).toBeInTheDocument();
  });

  it("delegates payment and key form changes and submissions", () => {
    render(<PixPanel {...baseProps} />);
    fireEvent.change(screen.getByLabelText("Chave Pix do destinatário"), { target: { value: "destino@email.com" } });
    fireEvent.change(screen.getByLabelText("Valor do Pix"), { target: { value: "30.00" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar Pix" }));
    fireEvent.change(screen.getByLabelText("Tipo da chave"), { target: { value: "CPF" } });
    fireEvent.change(screen.getByLabelText("Chave Pix", { selector: "input" }), { target: { value: "123" } });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar chave" }));
    expect(baseProps.onPixKeyChange).toHaveBeenCalledWith("destino@email.com");
    expect(baseProps.onPixAmountChange).toHaveBeenCalledWith("30.00");
    expect(baseProps.onPix).toHaveBeenCalledOnce();
    expect(baseProps.onPixKeyTypeChange).toHaveBeenCalledWith("CPF");
    expect(baseProps.onNewPixKeyChange).toHaveBeenCalledWith("123");
    expect(baseProps.onCreatePixKey).toHaveBeenCalledOnce();
  });

  it("renders registered keys and delegates deletion", () => {
    const onDeletePixKey = vi.fn();
    render(<PixPanel {...baseProps} pixKeys={[{ id: "key-1", type: "EMAIL", key: "a@b.com", createdAt: "2026-01-01" }]} onDeletePixKey={onDeletePixKey} />);
    expect(screen.getByText("a@b.com")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    expect(onDeletePixKey).toHaveBeenCalledWith("key-1");
  });

  it("disables actions while processing and exposes errors accessibly", () => {
    render(<PixPanel {...baseProps} pixLoading pixKeyLoading pixError="Falha no Pix." pixKeyError="Falha na chave." />);
    expect(screen.getByRole("button", { name: "Enviando Pix..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Processando..." })).toBeDisabled();
    expect(screen.getAllByRole("alert")).toHaveLength(2);
  });
});
