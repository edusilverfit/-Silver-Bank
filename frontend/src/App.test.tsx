import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import App from "./App";
import { apiRequest } from "./services/api";

vi.mock("./pages/Dashboard", () => ({
  default: ({ onLogout }: { onLogout: () => void }) => (
    <div>
      <h2>Dashboard de teste</h2>
      <button onClick={onLogout}>Sair</button>
    </div>
  ),
}));

vi.mock("./services/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

describe("App navigation", () => {
  beforeEach(() => {
    localStorage.clear();
    mockedApiRequest.mockReset();
    window.history.pushState({}, "", "/login");
  });

  test("exibe a página principal pública e permite acessar o login", () => {
    window.history.pushState({}, "", "/");
    render(<App />);

    expect(
      screen.getByRole("heading", { name: /o próximo passo da sua vida financeira/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Acessar conta" }));
    expect(screen.getByText("Acesse sua conta")).toBeInTheDocument();
  });

  test("navega da tela de login para recuperação de senha e retorna", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Esqueci minha senha" }));
    expect(screen.getByText("Recuperação de senha")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Voltar para o login" }));
    expect(screen.getByText("Acesse sua conta")).toBeInTheDocument();
  });

  test("navega para cadastro", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Criar minha conta" }));

    expect(screen.getByText("Crie sua conta")).toBeInTheDocument();
  });

  test("salva token após login e apresenta o dashboard", async () => {
    mockedApiRequest.mockResolvedValue({ token: "token-app-123" });
    render(<App />);

    fireEvent.change(screen.getByPlaceholderText("Digite seu e-mail"), {
      target: { value: "cliente@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Digite sua senha"), {
      target: { value: "senha-segura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => {
      expect(localStorage.getItem("silver_token")).toBe("token-app-123");
      expect(screen.getByText("Dashboard de teste")).toBeInTheDocument();
    });
  });

  test("remove token ao sair da conta", () => {
    localStorage.setItem("silver_token", "token-app-123");
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(localStorage.getItem("silver_token")).toBeNull();
    expect(
      screen.getByRole("heading", { name: /o próximo passo da sua vida financeira/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Acessar conta" }));
    expect(screen.getByText("Acesse sua conta")).toBeInTheDocument();
  });

  test("renderiza a tela de redefinição de senha para a rota correspondente", () => {
    window.history.replaceState({}, "", "/reset-password?token=reset-token");

    render(<App />);

    expect(screen.getByText("Crie uma nova senha")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Digite sua nova senha")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Confirme sua nova senha")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Voltar para o login" }));

    expect(screen.getByText("Acesse sua conta")).toBeInTheDocument();
  });

  test("acompanha mudanças de rota pelo histórico do navegador", async () => {
    render(<App />);

    await act(async () => {
      window.history.pushState({}, "", "/forgot-password");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(await screen.findByText("Recuperação de senha")).toBeInTheDocument();
  });
});
