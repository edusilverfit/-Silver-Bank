import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import { usePixPayment } from "./usePixPayment";

vi.mock("../services/api", () => ({ apiRequest: vi.fn() }));
const mockedApiRequest = vi.mocked(apiRequest);

describe("usePixPayment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("silver_token", "test-token");
  });

  it("validates an empty recipient key", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => usePixPayment(refresh));

    act(() => result.current.setPixAmount("30.00"));
    await act(async () => result.current.handlePix());

    expect(result.current.pixError).toBe("Informe a chave Pix do destinatário.");
    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("validates an invalid amount", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => usePixPayment(refresh));

    act(() => {
      result.current.setPixKey("recipient@example.com");
      result.current.setPixAmount("0");
    });
    await act(async () => result.current.handlePix());

    expect(result.current.pixError).toBe(
      "Informe um valor válido. Exemplo: 30.00",
    );
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  it("submits Pix, clears fields and refreshes the dashboard", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mockedApiRequest.mockResolvedValueOnce({ message: "Pix enviado." });
    const { result } = renderHook(() => usePixPayment(refresh));

    act(() => {
      result.current.setPixKey("  recipient@example.com  ");
      result.current.setPixAmount("30.00");
    });
    await act(async () => result.current.handlePix());

    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/accounts/pix",
      {
        method: "POST",
        body: JSON.stringify({
          key: "recipient@example.com",
          amount: "30.00",
        }),
      },
      "test-token",
    );
    expect(result.current.pixMessage).toBe("Pix enviado.");
    expect(result.current.pixKey).toBe("");
    expect(result.current.pixAmount).toBe("");
    expect(refresh).toHaveBeenCalledOnce();
    expect(result.current.pixLoading).toBe(false);
  });

  it("reports a missing session", async () => {
    localStorage.removeItem("silver_token");
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => usePixPayment(refresh));

    act(() => {
      result.current.setPixKey("recipient@example.com");
      result.current.setPixAmount("30.00");
    });
    await act(async () => result.current.handlePix());

    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.pixError).toBe(
      "Sessão não encontrada. Faça login novamente.",
    );
  });

  it("exposes API errors and resets loading state", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha na API"));
    const { result } = renderHook(() => usePixPayment(refresh));

    act(() => {
      result.current.setPixKey("recipient@example.com");
      result.current.setPixAmount("30.00");
    });
    await act(async () => result.current.handlePix());

    expect(result.current.pixError).toBe("Falha na API");
    expect(result.current.pixLoading).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });
});
