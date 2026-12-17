import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import type { User } from "../types/dashboard";
import { useProfile } from "./useProfile";

vi.mock("../services/api", () => ({ apiRequest: vi.fn() }));

const mockedApiRequest = vi.mocked(apiRequest);
const user: User = {
  id: "user-1",
  name: "Ana",
  email: "ana@example.com",
  createdAt: "2026-12-01T00:00:00.000Z",
};

describe("useProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("silver_token", "test-token");
  });

  it("initializes profile fields from the current user", async () => {
    const { result } = renderHook(() => useProfile(user, vi.fn()));
    await waitFor(() => {
      expect(result.current.profileName).toBe("Ana");
      expect(result.current.profileEmail).toBe("ana@example.com");
    });
  });

  it("updates profile and notifies the parent", async () => {
    const updatedUser = { ...user, name: "Ana Silva" };
    const onUserUpdated = vi.fn();
    mockedApiRequest.mockResolvedValueOnce({
      user: updatedUser,
      message: "Perfil atualizado.",
    });
    const { result } = renderHook(() => useProfile(user, onUserUpdated));

    await act(async () => {
      await result.current.handleUpdateProfile();
    });

    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/auth/profile",
      {
        method: "PUT",
        body: JSON.stringify({ name: "Ana", email: "ana@example.com" }),
      },
      "test-token",
    );
    expect(onUserUpdated).toHaveBeenCalledWith(updatedUser);
    expect(result.current.profileMessage).toBe("Perfil atualizado.");
    expect(result.current.profileLoading).toBe(false);
  });

  it("validates required fields before calling the API", async () => {
    const { result } = renderHook(() => useProfile(user, vi.fn()));
    act(() => result.current.setProfileName("  "));

    await act(async () => {
      await result.current.handleUpdateProfile();
    });

    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.profileError).toBe("Preencha todos os campos.");
  });

  it("reports a missing session", async () => {
    localStorage.removeItem("silver_token");
    const { result } = renderHook(() => useProfile(user, vi.fn()));

    await act(async () => {
      await result.current.handleUpdateProfile();
    });

    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.profileError).toBe(
      "Sessão expirada. Faça login novamente.",
    );
  });

  it("exposes API errors", async () => {
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha na API"));
    const { result } = renderHook(() => useProfile(user, vi.fn()));

    await act(async () => {
      await result.current.handleUpdateProfile();
    });

    expect(result.current.profileError).toBe("Falha na API");
    expect(result.current.profileLoading).toBe(false);
  });
});
