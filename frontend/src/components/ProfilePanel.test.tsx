import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ProfilePanel from "./ProfilePanel";

function renderProfile(overrides: Partial<React.ComponentProps<typeof ProfilePanel>> = {}) {
  const props = {
    profileName: "Cliente Silver",
    profileEmail: "cliente@example.com",
    profileLoading: false,
    profileMessage: "",
    profileError: "",
    onProfileNameChange: vi.fn(),
    onProfileEmailChange: vi.fn(),
    onUpdateProfile: vi.fn(),
    currentPassword: "current123",
    newPassword: "new123456",
    confirmPassword: "new123456",
    passwordLoading: false,
    passwordMessage: "",
    passwordError: "",
    onCurrentPasswordChange: vi.fn(),
    onNewPasswordChange: vi.fn(),
    onConfirmPasswordChange: vi.fn(),
    onChangePassword: vi.fn(),
    ...overrides,
  };
  return { ...render(<ProfilePanel {...props} />), props };
}

describe("ProfilePanel", () => {
  it("renders profile fields and delegates changes", () => {
    const { props } = renderProfile();

    expect(screen.getByRole("heading", { name: "Meu Perfil" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nome completo")).toHaveValue("Cliente Silver");
    expect(screen.getByLabelText("E-mail")).toHaveValue("cliente@example.com");

    fireEvent.change(screen.getByLabelText("Nome completo"), { target: { value: "Novo Cliente" } });
    fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "novo@example.com" } });

    expect(props.onProfileNameChange).toHaveBeenCalledWith("Novo Cliente");
    expect(props.onProfileEmailChange).toHaveBeenCalledWith("novo@example.com");
  });

  it("delegates profile updates and displays feedback", () => {
    const { props } = renderProfile({
      profileMessage: "Perfil atualizado.",
      profileError: "Falha ao atualizar perfil.",
    });

    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect(props.onUpdateProfile).toHaveBeenCalledOnce();
    expect(screen.getByText("Perfil atualizado.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Falha ao atualizar perfil.");
  });

  it("renders password fields and delegates changes and submission", () => {
    const { props } = renderProfile();

    expect(screen.getByRole("heading", { name: "Alterar senha" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "old-password" } });
    fireEvent.change(screen.getByLabelText("Nova senha"), { target: { value: "new-password" } });
    fireEvent.change(screen.getByLabelText("Confirmar nova senha"), { target: { value: "new-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Alterar senha" }));

    expect(props.onCurrentPasswordChange).toHaveBeenCalledWith("old-password");
    expect(props.onNewPasswordChange).toHaveBeenCalledWith("new-password");
    expect(props.onConfirmPasswordChange).toHaveBeenCalledWith("new-password");
    expect(props.onChangePassword).toHaveBeenCalledOnce();
  });

  it("disables actions while requests are loading", () => {
    renderProfile({ profileLoading: true, passwordLoading: true });

    expect(screen.getByRole("button", { name: "Salvando..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Alterando..." })).toBeDisabled();
  });

  it("shows password success and accessible error feedback", () => {
    renderProfile({
      passwordMessage: "Senha alterada.",
      passwordError: "Senha atual inválida.",
    });

    expect(screen.getByText("Senha alterada.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Senha atual inválida.");
  });
});
