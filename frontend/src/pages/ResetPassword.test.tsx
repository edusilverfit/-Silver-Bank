import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ResetPassword from "./ResetPassword";
import { apiRequest } from "../services/api";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

describe("ResetPassword", () => {
  beforeEach(() => {
    mockedApiRequest.mockReset();
    window.history.pushState({}, "", "/reset-password?token=token-123");
  });

  afterEach(() => {
    window.history.pushState({}, "", "/");
  });

  function fillPasswords(password: string, confirmation: string) {
    fireEvent.change(screen.getByPlaceholderText("Digite sua nova senha"), {
      target: { value: password },
    });
    fireEvent.change(screen.getByPlaceholderText("Confirme sua nova senha"), {
      target: { value: confirmation },
    });
  }

  test("impede redefinição quando as senhas não coincidem", () => {
    render(<ResetPassword onBack={vi.fn()} />);
    fillPasswords("senha-segura", "senha-diferente");
    fireEvent.submit(screen.getByRole("button", { name: "Redefinir senha" }).closest("form")!);

    expect(screen.getByText("As senhas não são iguais.")).toBeInTheDocument();
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  test("impede redefinição com senha menor que oito caracteres", () => {
    render(<ResetPassword onBack={vi.fn()} />);
    fillPasswords("1234567", "1234567");
    fireEvent.submit(screen.getByRole("button", { name: "Redefinir senha" }).closest("form")!);

    expect(screen.getByText("A senha precisa ter pelo menos 8 caracteres.")).toBeInTheDocument();
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  test("envia token e nova senha e exibe confirmação", async () => {
    mockedApiRequest.mockResolvedValue({ message: "Senha redefinida com sucesso!" });
    render(<ResetPassword onBack={vi.fn()} />);
    fillPasswords("senha-nova-segura", "senha-nova-segura");
    fireEvent.click(screen.getByRole("button", { name: "Redefinir senha" }));

    await waitFor(() => {
      expect(mockedApiRequest).toHaveBeenCalledWith("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({
          token: "token-123",
          newPassword: "senha-nova-segura",
        }),
      });
    });

    expect(await screen.findByText("Senha redefinida com sucesso!")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Digite sua nova senha")).toHaveValue("");
  });

  test("não envia quando não existe token na URL", () => {
    window.history.pushState({}, "", "/reset-password");
    render(<ResetPassword onBack={vi.fn()} />);
    fillPasswords("senha-nova-segura", "senha-nova-segura");
    fireEvent.submit(screen.getByRole("button", { name: "Redefinir senha" }).closest("form")!);

    expect(screen.getByText("Link de recuperação inválido ou incompleto.")).toBeInTheDocument();
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  test("aciona retorno para o login", () => {
    const onBack = vi.fn();
    render(<ResetPassword onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Voltar para o login" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  test("desabilita a redefinição enquanto a solicitação está em andamento", async () => {
    let resolveRequest!: (value: { message: string }) => void;
    mockedApiRequest.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );

    render(<ResetPassword onBack={vi.fn()} />);
    fillPasswords("senha-nova-segura", "senha-nova-segura");
    fireEvent.click(screen.getByRole("button", { name: "Redefinir senha" }));

    expect(screen.getByRole("button", { name: "Redefinindo..." })).toBeDisabled();

    resolveRequest({ message: "Senha redefinida." });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Redefinir senha" })).toBeDisabled();
    });
    expect(screen.getByText("Senha redefinida.")).toBeInTheDocument();
  });

});
