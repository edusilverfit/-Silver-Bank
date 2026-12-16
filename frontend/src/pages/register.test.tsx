import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import Register from "./register";
import { apiRequest } from "../services/api";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

describe("Register", () => {
  beforeEach(() => {
    mockedApiRequest.mockReset();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function fillForm(password: string, confirmation: string) {
    fireEvent.change(screen.getByPlaceholderText("Digite seu nome completo"), {
      target: { value: "Cliente Silver" },
    });
    fireEvent.change(screen.getByPlaceholderText("Digite seu e-mail"), {
      target: { value: "cliente@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Mínimo de 8 caracteres"), {
      target: { value: password },
    });
    fireEvent.change(screen.getByPlaceholderText("Digite sua senha novamente"), {
      target: { value: confirmation },
    });
  }

  test("impede cadastro quando as senhas não coincidem", () => {
    render(<Register onBack={vi.fn()} onSuccess={vi.fn()} />);
    fillForm("senha-segura", "senha-diferente");
    fireEvent.click(screen.getByRole("button", { name: "Criar minha conta" }));

    expect(screen.getByText("As senhas não coincidem.")).toBeInTheDocument();
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  test("impede cadastro com senha menor que oito caracteres", () => {
    render(<Register onBack={vi.fn()} onSuccess={vi.fn()} />);
    fillForm("1234567", "1234567");
    fireEvent.submit(screen.getByRole("button", { name: "Criar minha conta" }).closest("form")!);

    expect(screen.getByText("A senha precisa ter pelo menos 8 caracteres.")).toBeInTheDocument();
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  test("envia dados válidos e informa sucesso", async () => {
    mockedApiRequest.mockResolvedValue({ message: "Cadastro concluído!" });
    const onSuccess = vi.fn();
    render(<Register onBack={vi.fn()} onSuccess={onSuccess} />);

    fillForm("senha-segura", "senha-segura");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Criar minha conta" }));
      await Promise.resolve();
    });

    expect(mockedApiRequest).toHaveBeenCalledWith("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Cliente Silver",
        email: "cliente@example.com",
        password: "senha-segura",
      }),
    });
    expect(screen.getByText("Cadastro concluído!")).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  test("cancela o redirecionamento pendente ao desmontar o componente", async () => {
    mockedApiRequest.mockResolvedValue({ message: "Cadastro concluído!" });
    const onSuccess = vi.fn();
    const { unmount } = render(
      <Register onBack={vi.fn()} onSuccess={onSuccess} />,
    );

    fillForm("senha-segura", "senha-segura");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Criar minha conta" }));
      await Promise.resolve();
    });

    unmount();

    await act(async () => {
      vi.advanceTimersByTime(1500);
    });

    expect(onSuccess).not.toHaveBeenCalled();
  });

  test("aciona onBack", () => {
    const onBack = vi.fn();
    render(<Register onBack={onBack} onSuccess={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Voltar para o login" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  test("ignora a resposta quando o cadastro termina após desmontar o componente", async () => {
    let resolveRequest!: (value: { message: string }) => void;
    mockedApiRequest.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );

    const onSuccess = vi.fn();
    const { unmount } = render(
      <Register onBack={vi.fn()} onSuccess={onSuccess} />,
    );

    fillForm("senha-segura", "senha-segura");
    fireEvent.click(screen.getByRole("button", { name: "Criar minha conta" }));

    expect(screen.getByRole("button", { name: "Cadastrando..." })).toBeDisabled();

    unmount();

    await act(async () => {
      resolveRequest({ message: "Cadastro concluído!" });
      await Promise.resolve();
    });

    await act(async () => {
      vi.advanceTimersByTime(1500);
    });

    expect(onSuccess).not.toHaveBeenCalled();
  });

});
