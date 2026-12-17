import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import type { PixKey } from "../types/dashboard";
import { usePixKeys } from "./usePixKeys";

vi.mock("../services/api", () => ({ apiRequest: vi.fn() }));
const mockedApiRequest = vi.mocked(apiRequest);

const pixKey: PixKey = {
  id: "pix-1",
  type: "EMAIL",
  key: "user@example.com",
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("usePixKeys", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("confirm", vi.fn(() => true));
    localStorage.setItem("silver_token", "test-token");
  });

  it("loads registered Pix keys", async () => {
    mockedApiRequest.mockResolvedValueOnce({ pixKeys: [pixKey] });
    const { result } = renderHook(() => usePixKeys());

    await act(async () => result.current.loadPixKeys());

    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/accounts/pix-keys",
      {},
      "test-token",
    );
    expect(result.current.pixKeys).toEqual([pixKey]);
  });

  it("reports a missing session while loading", async () => {
    localStorage.removeItem("silver_token");
    const { result } = renderHook(() => usePixKeys());

    await expect(
      act(async () => result.current.loadPixKeys()),
    ).rejects.toThrow("Sessão não encontrada. Faça login novamente.");
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  it("validates an empty key without calling the API", async () => {
    const { result } = renderHook(() => usePixKeys());

    await act(async () => result.current.handleCreatePixKey());

    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.pixKeyError).toBe("Informe uma chave Pix.");
  });

  it("creates a key and refreshes the list", async () => {
    mockedApiRequest
      .mockResolvedValueOnce({ message: "Chave cadastrada." })
      .mockResolvedValueOnce({ pixKeys: [pixKey] });
    const { result } = renderHook(() => usePixKeys());

    act(() => {
      result.current.setNewPixKey("  user@example.com  ");
      result.current.setPixKeyType("EMAIL");
    });
    await act(async () => result.current.handleCreatePixKey());

    expect(mockedApiRequest).toHaveBeenNthCalledWith(
      1,
      "/accounts/pix-keys",
      {
        method: "POST",
        body: JSON.stringify({ type: "EMAIL", key: "user@example.com" }),
      },
      "test-token",
    );
    expect(result.current.pixKeys).toEqual([pixKey]);
    expect(result.current.newPixKey).toBe("");
    expect(result.current.pixKeyMessage).toBe("Chave cadastrada.");
    expect(result.current.pixKeyLoading).toBe(false);
  });

  it("deletes a key after confirmation and refreshes the list", async () => {
    mockedApiRequest
      .mockResolvedValueOnce({ message: "Chave excluída." })
      .mockResolvedValueOnce({ pixKeys: [] });
    const { result } = renderHook(() => usePixKeys());

    await act(async () => result.current.handleDeletePixKey("pix-1"));

    expect(window.confirm).toHaveBeenCalledWith(
      "Tem certeza que deseja excluir esta chave Pix?",
    );
    expect(mockedApiRequest).toHaveBeenNthCalledWith(
      1,
      "/accounts/pix-keys/pix-1",
      { method: "DELETE" },
      "test-token",
    );
    expect(result.current.pixKeys).toEqual([]);
    expect(result.current.pixKeyMessage).toBe("Chave excluída.");
  });

  it("does not delete when confirmation is cancelled", async () => {
    vi.stubGlobal("confirm", vi.fn(() => false));
    const { result } = renderHook(() => usePixKeys());

    await act(async () => result.current.handleDeletePixKey("pix-1"));

    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  it("exposes API errors", async () => {
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha na API"));
    const { result } = renderHook(() => usePixKeys());

    act(() => result.current.setNewPixKey("user@example.com"));
    await act(async () => result.current.handleCreatePixKey());

    expect(result.current.pixKeyError).toBe("Falha na API");
    expect(result.current.pixKeyLoading).toBe(false);
  });
});
