import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import { useChangePassword } from "./useChangePassword";

vi.mock("../services/api", () => ({ apiRequest: vi.fn() }));
const mockedApiRequest = vi.mocked(apiRequest);

describe("useChangePassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("silver_token", "test-token");
  });

  function fillFields(result: { current: ReturnType<typeof useChangePassword> }) {
    act(() => {
      result.current.setCurrentPassword("OldPassword1");
      result.current.setNewPassword("NewPassword1");
      result.current.setConfirmPassword("NewPassword1");
    });
  }

  it("changes the password and clears the form", async () => {
    mockedApiRequest.mockResolvedValueOnce({ message: "Senha atualizada." });
    const { result } = renderHook(() => useChangePassword());
    fillFields(result);

    await act(async () => {
      await result.current.handleChangePassword();
    });

    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/auth/change-password",
      {
        method: "PUT",
        body: JSON.stringify({
          currentPassword: "OldPassword1",
          newPassword: "NewPassword1",
        }),
      },
      "test-token",
    );
    expect(result.current.currentPassword).toBe("");
    expect(result.current.newPassword).toBe("");
    expect(result.current.confirmPassword).toBe("");
    expect(result.current.passwordMessage).toBe("Senha atualizada.");
    expect(result.current.passwordLoading).toBe(false);
  });

  it("requires all password fields", async () => {
    const { result } = renderHook(() => useChangePassword());
    await act(async () => result.current.handleChangePassword());
    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.passwordError).toBe(
      "Preencha todos os campos de senha.",
    );
  });

  it("requires at least eight characters", async () => {
    const { result } = renderHook(() => useChangePassword());
    fillFields(result);
    act(() => result.current.setNewPassword("short"));
    await act(async () => result.current.handleChangePassword());
    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.passwordError).toBe(
      "A nova senha precisa ter pelo menos 8 caracteres.",
    );
  });

  it("requires matching new passwords", async () => {
    const { result } = renderHook(() => useChangePassword());
    fillFields(result);
    act(() => result.current.setConfirmPassword("DifferentPassword"));
    await act(async () => result.current.handleChangePassword());
    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.passwordError).toBe(
      "A confirmação da nova senha não corresponde.",
    );
  });

  it("reports a missing session", async () => {
    localStorage.removeItem("silver_token");
    const { result } = renderHook(() => useChangePassword());
    fillFields(result);
    await act(async () => result.current.handleChangePassword());
    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.passwordError).toBe(
      "Sessão expirada. Faça login novamente.",
    );
  });

  it("exposes API errors", async () => {
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha na API"));
    const { result } = renderHook(() => useChangePassword());
    fillFields(result);
    await act(async () => result.current.handleChangePassword());
    expect(result.current.passwordError).toBe("Falha na API");
    expect(result.current.passwordLoading).toBe(false);
  });
});
