import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import { useTransfer } from "./useTransfer";

vi.mock("../services/api", () => ({ apiRequest: vi.fn() }));
const mockedApiRequest = vi.mocked(apiRequest);

describe("useTransfer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("silver_token", "test-token");
  });

  it("validates an invalid destination account", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useTransfer(refresh));

    act(() => {
      result.current.setTransferAccount("123");
      result.current.setTransferAmount("50.00");
    });
    await act(async () => result.current.handleTransfer());

    expect(result.current.transferError).toBe(
      "Informe um número de conta válido com 8 dígitos.",
    );
    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("validates an invalid amount", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useTransfer(refresh));

    act(() => {
      result.current.setTransferAccount("12345678");
      result.current.setTransferAmount("0");
    });
    await act(async () => result.current.handleTransfer());

    expect(result.current.transferError).toBe(
      "Informe um valor válido. Exemplo: 50.00",
    );
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  it("submits the transfer, clears fields and refreshes the dashboard", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mockedApiRequest.mockResolvedValueOnce({ message: "Transferência concluída." });
    const { result } = renderHook(() => useTransfer(refresh));

    act(() => {
      result.current.setTransferAccount("12345678");
      result.current.setTransferAmount("50.00");
    });
    await act(async () => result.current.handleTransfer());

    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/accounts/transfer",
      {
        method: "POST",
        body: JSON.stringify({
          destinationAccount: "12345678",
          amount: "50.00",
        }),
      },
      "test-token",
    );
    expect(result.current.transferMessage).toBe("Transferência concluída.");
    expect(result.current.transferAccount).toBe("");
    expect(result.current.transferAmount).toBe("");
    expect(refresh).toHaveBeenCalledOnce();
    expect(result.current.transferLoading).toBe(false);
  });

  it("reports a missing session", async () => {
    localStorage.removeItem("silver_token");
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useTransfer(refresh));

    act(() => {
      result.current.setTransferAccount("12345678");
      result.current.setTransferAmount("50.00");
    });
    await act(async () => result.current.handleTransfer());

    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.transferError).toBe(
      "Sessão não encontrada. Faça login novamente.",
    );
  });

  it("exposes API errors and resets loading state", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha na API"));
    const { result } = renderHook(() => useTransfer(refresh));

    act(() => {
      result.current.setTransferAccount("12345678");
      result.current.setTransferAmount("50.00");
    });
    await act(async () => result.current.handleTransfer());

    expect(result.current.transferError).toBe("Falha na API");
    expect(result.current.transferLoading).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });
});
