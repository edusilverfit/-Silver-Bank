import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import ForgotPassword from "./ForgotPassword";
import { apiRequest } from "../services/api";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

describe("ForgotPassword", () => {
  beforeEach(() => {
    mockedApiRequest.mockReset();
  });

  test("envia e-mail e exibe a confirmação da solicitação", async () => {
    mockedApiRequest.mockResolvedValue({
      message: "Se o e-mail estiver cadastrado, você receberá um link.",
    });
    render(<ForgotPassword onBack={vi.fn()} />);

    fireEvent.change(screen.getByPlaceholderText("Digite seu e-mail"), {
      target: { value: "cliente@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar link de recuperação" }));

    await waitFor(() => {
      expect(mockedApiRequest).toHaveBeenCalledWith("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: "cliente@example.com" }),
      });
    });
    expect(await screen.findByText(
      "Se o e-mail estiver cadastrado, você receberá um link.",
    )).toBeInTheDocument();
  });

  test("exibe erro quando a API falha", async () => {
    mockedApiRequest.mockRejectedValue(new Error("Falha ao enviar e-mail"));
    render(<ForgotPassword onBack={vi.fn()} />);

    fireEvent.change(screen.getByPlaceholderText("Digite seu e-mail"), {
      target: { value: "cliente@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar link de recuperação" }));

    expect(await screen.findByText("Falha ao enviar e-mail")).toBeInTheDocument();
  });

  test("aciona retorno para o login", () => {
    const onBack = vi.fn();
    render(<ForgotPassword onBack={onBack} />);

    fireEvent.click(screen.getByRole("button", { name: "Voltar para o login" }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  test("desabilita o envio enquanto a solicitação está em andamento", async () => {
    let resolveRequest!: (value: { message: string }) => void;
    mockedApiRequest.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );

    render(<ForgotPassword onBack={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText("Digite seu e-mail"), {
      target: { value: "cliente@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar link de recuperação" }));

    expect(screen.getByRole("button", { name: "Enviando..." })).toBeDisabled();

    resolveRequest({ message: "Solicitação recebida." });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Enviar link de recuperação" })).toBeEnabled();
    });
  });

});
