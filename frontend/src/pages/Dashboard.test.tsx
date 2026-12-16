import type { ReactNode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import Dashboard from "./Dashboard";
import { apiRequest } from "../services/api";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

vi.mock("recharts", () => {
  const Container = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  const Empty = () => null;

  return {
    ResponsiveContainer: Container,
    BarChart: Container,
    PieChart: Container,
    Bar: Empty,
    CartesianGrid: Empty,
    Cell: Empty,
    Pie: Empty,
    Tooltip: Empty,
    XAxis: Empty,
    YAxis: Empty,
  };
});

const mockedApiRequest = vi.mocked(apiRequest);

const account = {
  id: "account-1",
  accountNumber: "12345678",
  balance: "1500.00",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const user = {
  id: "user-1",
  name: "Cliente Silver",
  email: "cliente@example.com",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const notification = {
  id: "notification-1",
  title: "Depósito realizado",
  message: "Seu depósito foi concluído.",
  type: "DEPOSIT",
  readAt: null,
  createdAt: "2026-12-15T10:00:00.000Z",
};

const activeCard = {
  id: "card-1",
  lastFour: "1234",
  holderName: "Cliente Silver",
  expiryMonth: 5,
  expiryYear: 2030,
  status: "ACTIVE" as const,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("Dashboard", () => {
  let currentCard: Omit<typeof activeCard, "status"> & { status: "ACTIVE" | "BLOCKED" };

  beforeEach(() => {
    localStorage.setItem("silver_token", "test-token");
    currentCard = { ...activeCard };
    mockedApiRequest.mockReset();
    mockedApiRequest.mockImplementation(async (path: string, options?: RequestInit) => {
      if (path === "/accounts") return { account };
      if (path.startsWith("/accounts/statement")) {
        return {
          transactions: [],
          pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
        };
      }
      if (path === "/accounts/pix-keys" && options?.method === "POST") {
        return { message: "Chave Pix cadastrada com sucesso!" };
      }
      if (path === "/accounts/pix-keys") return { pixKeys: [] };
      if (path === "/accounts/transfer") {
        return { message: "Transferência realizada com sucesso!" };
      }
      if (path === "/accounts/pix") return { message: "Pix realizado com sucesso!" };
      if (path === "/auth/profile") {
        return { user: { ...user, name: "Cliente Atualizado" }, message: "Perfil atualizado com sucesso!" };
      }
      if (path === "/auth/change-password") {
        return { message: "Senha alterada com sucesso!" };
      }
      if (path === "/notifications/read-all") return {};
      if (path === "/auth/me") return { user };
      if (path === "/notifications") {
        return { notifications: [notification], unreadCount: 1 };
      }
      if (path === "/virtual-card") return { card: currentCard };
      if (path === "/security-activities") return { activities: [] };
      if (path === "/virtual-card/block") {
        currentCard = { ...activeCard, status: "BLOCKED" };
        return { card: currentCard };
      }
      if (path.startsWith("/notifications/")) return {};
      return {};
    });
  });

  test("carrega e apresenta dados da conta e do cliente", async () => {
    render(<Dashboard onLogout={vi.fn()} />);

    expect(await screen.findByText("Visão Geral")).toBeInTheDocument();
    expect(screen.getAllByText("Cliente Silver").length).toBeGreaterThan(0);
    expect(screen.getByText(/12345678/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bloquear cartão" })).toBeInTheDocument();
  });

  test("bloqueia cartão virtual e apresenta confirmação", async () => {
    render(<Dashboard onLogout={vi.fn()} />);

    const blockButton = await screen.findByRole("button", { name: "Bloquear cartão" });
    fireEvent.click(blockButton);

    expect(await screen.findByText("Cartão virtual bloqueado com sucesso.")).toBeInTheDocument();
    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/virtual-card/block",
      { method: "PATCH" },
      "test-token",
    );
    expect(await screen.findByRole("button", { name: "Desbloquear cartão" })).toBeInTheDocument();
  });

  test("abre notificações e marca uma notificação como lida", async () => {
    render(<Dashboard onLogout={vi.fn()} />);

    fireEvent.click(await screen.findByRole("button", { name: "Notificações, 1 não lidas" }));

    expect(await screen.findByText("Depósito realizado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Depósito realizado/ }));

    await waitFor(() => {
      expect(mockedApiRequest).toHaveBeenCalledWith(
        "/notifications/notification-1/read",
        { method: "PATCH" },
        "test-token",
      );
    });
  });

  test("mantém perfil e segurança em páginas independentes", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");

    fireEvent.click(screen.getByRole("button", { name: "Meu Perfil" }));
    expect(await screen.findByLabelText("Senha atual")).toBeInTheDocument();
    expect(screen.getAllByLabelText("Senha atual")).toHaveLength(1);
    expect(screen.getAllByLabelText("Nova senha")).toHaveLength(1);
    expect(screen.getAllByLabelText("Confirmar nova senha")).toHaveLength(1);
    expect(screen.queryByRole("heading", { name: "Central de Segurança" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Segurança" }));
    expect(await screen.findByRole("heading", { name: "Central de Segurança" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Senha atual")).not.toBeInTheDocument();
  });

  test("alterna entre páginas sem empilhar todo o conteúdo", async () => {
    render(<Dashboard onLogout={vi.fn()} />);

    expect(await screen.findByText("Saldo disponível")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Operações" }));
    expect(await screen.findByLabelText("Valor da operação")).toBeInTheDocument();
    expect(screen.queryByText("Saldo disponível")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sobre o SilverBank" }));
    expect(await screen.findByRole("heading", { name: "Nossa história" })).toBeInTheDocument();
    expect(screen.getByText(/O SilverBank surgiu como um projeto de banco digital/)).toBeInTheDocument();
  });

  test("aciona logout a partir do dashboard", async () => {
    const onLogout = vi.fn();
    render(<Dashboard onLogout={onLogout} />);

    fireEvent.click(await screen.findByRole("button", { name: "Sair da conta" }));

    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  test("valida valor de depósito antes de chamar a API", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");
    fireEvent.click(screen.getByRole("button", { name: "Operações" }));
    fireEvent.change(screen.getByLabelText("Valor da operação"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Depositar" }));

    expect(screen.getByText("Informe um valor válido. Exemplo: 150.00")).toBeInTheDocument();
    expect(mockedApiRequest).not.toHaveBeenCalledWith(
      "/accounts/deposit",
      expect.anything(),
      expect.anything(),
    );
  });

  test("realiza depósito e atualiza o dashboard", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");
    fireEvent.click(screen.getByRole("button", { name: "Operações" }));

    fireEvent.change(screen.getByLabelText("Valor da operação"), {
      target: { value: "150.00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Depositar" }));

    expect(await screen.findByText("Depósito realizado com sucesso!")).toBeInTheDocument();
    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/accounts/deposit",
      {
        method: "POST",
        body: JSON.stringify({ amount: "150.00" }),
      },
      "test-token",
    );
  });

  test("rejeita transferência quando o número da conta está incompleto", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");
    fireEvent.click(screen.getByRole("button", { name: "Transferências" }));
    fireEvent.change(screen.getByLabelText("Valor da transferência"), {
      target: { value: "50.00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar transferência" }));

    expect(screen.getAllByText("Informe um número de conta válido com 8 dígitos.").length).toBeGreaterThan(0);
    expect(mockedApiRequest).not.toHaveBeenCalledWith(
      "/accounts/transfer",
      expect.anything(),
      expect.anything(),
    );
  });

  test("valida chave e valor antes de enviar Pix", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");
    fireEvent.click(screen.getByRole("button", { name: "Pix e Chaves" }));
    fireEvent.change(screen.getByLabelText("Chave Pix do destinatário"), {
      target: { value: "destino@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Valor do Pix"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar Pix" }));

    expect(screen.getAllByText("Informe um valor válido. Exemplo: 30.00").length).toBeGreaterThan(0);
    expect(mockedApiRequest).not.toHaveBeenCalledWith(
      "/accounts/pix",
      expect.anything(),
      expect.anything(),
    );
  });

  test("valida campos obrigatórios do perfil", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");

    fireEvent.click(screen.getByRole("button", { name: "Meu Perfil" }));
    fireEvent.change(screen.getByLabelText("Nome completo"), {
      target: { value: " " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect(screen.getByText("Preencha todos os campos.")).toBeInTheDocument();
    expect(mockedApiRequest).not.toHaveBeenCalledWith(
      "/auth/profile",
      expect.anything(),
      expect.anything(),
    );
  });

  test("valida campos obrigatórios ao alterar senha", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");
    fireEvent.click(screen.getByRole("button", { name: "Meu Perfil" }));

    fireEvent.click(screen.getByRole("button", { name: "Alterar senha" }));

    expect(screen.getAllByText("Preencha todos os campos de senha.").length).toBeGreaterThan(0);
    expect(mockedApiRequest).not.toHaveBeenCalledWith(
      "/auth/change-password",
      expect.anything(),
      expect.anything(),
    );
  });


  test("realiza transferência bancária e atualiza a conta", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");
    fireEvent.click(screen.getByRole("button", { name: "Transferências" }));

    fireEvent.change(screen.getByLabelText("Número da conta de destino"), {
      target: { value: "87654321" },
    });
    fireEvent.change(screen.getByLabelText("Valor da transferência"), {
      target: { value: "50.00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar transferência" }));

    expect((await screen.findAllByText("Transferência realizada com sucesso!")).length).toBeGreaterThan(0);
    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/accounts/transfer",
      {
        method: "POST",
        body: JSON.stringify({
          destinationAccount: "87654321",
          amount: "50.00",
        }),
      },
      "test-token",
    );
  });

  test("realiza Pix com chave e valor válidos", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");
    fireEvent.click(screen.getByRole("button", { name: "Pix e Chaves" }));

    fireEvent.change(screen.getByLabelText("Chave Pix do destinatário"), {
      target: { value: "destino@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Valor do Pix"), {
      target: { value: "30.00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar Pix" }));

    expect((await screen.findAllByText("Pix realizado com sucesso!")).length).toBeGreaterThan(0);
    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/accounts/pix",
      {
        method: "POST",
        body: JSON.stringify({
          key: "destino@example.com",
          amount: "30.00",
        }),
      },
      "test-token",
    );
  });

  test("cadastra uma nova chave Pix", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");

    fireEvent.click(screen.getByRole("button", { name: "Pix e Chaves" }));
    fireEvent.change(screen.getByLabelText("Tipo da chave"), {
      target: { value: "EMAIL" },
    });
    fireEvent.change(screen.getByPlaceholderText("Digite sua chave Pix"), {
      target: { value: "cliente@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cadastrar chave" }));

    expect(await screen.findByText("Chave Pix cadastrada com sucesso!")).toBeInTheDocument();
    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/accounts/pix-keys",
      {
        method: "POST",
        body: JSON.stringify({
          type: "EMAIL",
          key: "cliente@example.com",
        }),
      },
      "test-token",
    );
  });

  test("atualiza perfil com dados válidos", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");
    fireEvent.click(screen.getByRole("button", { name: "Meu Perfil" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Nome completo")).toHaveValue("Cliente Silver");
    });

    fireEvent.change(screen.getByLabelText("Nome completo"), {
      target: { value: "Cliente Atualizado" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect(await screen.findByText("Perfil atualizado com sucesso!")).toBeInTheDocument();
    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/auth/profile",
      {
        method: "PUT",
        body: JSON.stringify({
          name: "Cliente Atualizado",
          email: "cliente@example.com",
        }),
      },
      "test-token",
    );
  });

  test("altera senha quando os campos são válidos", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    await screen.findByText("Visão Geral");

    fireEvent.click(screen.getByRole("button", { name: "Meu Perfil" }));
    fireEvent.change(screen.getByLabelText("Senha atual"), {
      target: { value: "senha-atual" },
    });
    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "senha-nova-segura" },
    });
    fireEvent.change(screen.getByLabelText("Confirmar nova senha"), {
      target: { value: "senha-nova-segura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Alterar senha" }));

    expect((await screen.findAllByText("Senha alterada com sucesso!")).length).toBeGreaterThan(0);
    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/auth/change-password",
      {
        method: "PUT",
        body: JSON.stringify({
          currentPassword: "senha-atual",
          newPassword: "senha-nova-segura",
        }),
      },
      "test-token",
    );
  });

  test("marca todas as notificações como lidas", async () => {
    render(<Dashboard onLogout={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Notificações, 1 não lidas" }));
    fireEvent.click(await screen.findByRole("button", { name: "Marcar todas como lidas" }));

    await waitFor(() => {
      expect(mockedApiRequest).toHaveBeenCalledWith(
        "/notifications/read-all",
        { method: "PATCH" },
        "test-token",
      );
    });
  });

});
