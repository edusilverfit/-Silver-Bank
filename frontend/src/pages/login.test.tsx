import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import Login from "./login";
import { apiRequest } from "../services/api";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

describe("Login", () => {
  beforeEach(() => {
    mockedApiRequest.mockReset();
  });

  test("envia credenciais e chama onLogin com o token recebido", async () => {
    const onLogin = vi.fn();
    mockedApiRequest.mockResolvedValue({ token: "token-123" });

    render(
      <Login
        onLogin={onLogin}
        onForgotPassword={vi.fn()}
        onRegister={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Digite seu e-mail"), {
      target: { value: "cliente@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Digite sua senha"), {
      target: { value: "senha-segura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => {
      expect(mockedApiRequest).toHaveBeenCalledWith("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "cliente@example.com",
          password: "senha-segura",
        }),
      });
      expect(onLogin).toHaveBeenCalledWith("token-123");
    });
  });

  test("mostra erro quando a autenticação falha", async () => {
    mockedApiRequest.mockRejectedValue(new Error("Credenciais inválidas"));

    render(
      <Login
        onLogin={vi.fn()}
        onForgotPassword={vi.fn()}
        onRegister={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText("Digite seu e-mail"), {
      target: { value: "cliente@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Digite sua senha"), {
      target: { value: "senha-incorreta" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByText("Credenciais inválidas")).toBeInTheDocument();
  });

  test("alterna a visibilidade da senha", () => {
    render(
      <Login
        onLogin={vi.fn()}
        onForgotPassword={vi.fn()}
        onRegister={vi.fn()}
      />,
    );

    const password = screen.getByPlaceholderText("Digite sua senha");
    expect(password).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(password).toHaveAttribute("type", "text");

    fireEvent.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(password).toHaveAttribute("type", "password");
  });

  test("aciona navegação para recuperação de senha e cadastro", () => {
    const onForgotPassword = vi.fn();
    const onRegister = vi.fn();

    render(
      <Login
        onLogin={vi.fn()}
        onForgotPassword={onForgotPassword}
        onRegister={onRegister}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Esqueci minha senha" }));
    fireEvent.click(screen.getByRole("button", { name: "Criar minha conta" }));

    expect(onForgotPassword).toHaveBeenCalledTimes(1);
    expect(onRegister).toHaveBeenCalledTimes(1);
  });

  test("desabilita o login enquanto a autenticação está em andamento", async () => {
    let resolveRequest!: (value: { token: string }) => void;
    mockedApiRequest.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );

    render(
      <Login
        onLogin={vi.fn()}
        onForgotPassword={vi.fn()}
        onRegister={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText("Digite seu e-mail"), {
      target: { value: "cliente@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Digite sua senha"), {
      target: { value: "senha-segura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(screen.getByRole("button", { name: "Entrando..." })).toBeDisabled();

    resolveRequest({ token: "token-123" });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Entrar" })).toBeEnabled();
    });
  });

});
