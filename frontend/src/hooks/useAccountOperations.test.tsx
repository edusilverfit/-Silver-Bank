import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import { useAccountOperations } from "./useAccountOperations";

vi.mock("../services/api", () => ({ apiRequest: vi.fn() }));
const mockedApiRequest = vi.mocked(apiRequest);

describe("useAccountOperations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("silver_token", "test-token");
  });

  it("rejects an invalid amount", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useAccountOperations(refresh));

    act(() => result.current.setAmount("0"));
    await act(async () => result.current.handleOperation("deposit"));

    expect(result.current.error).toBe("Informe um valor válido. Exemplo: 150.00");
    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("rejects amounts with more than two decimal places", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useAccountOperations(refresh));

    act(() => result.current.setAmount("12.345"));
    await act(async () => result.current.handleOperation("withdraw"));

    expect(result.current.error).toBe("Informe um valor válido. Exemplo: 150.00");
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  it.each(["deposit", "withdraw"] as const)("submits a %s and refreshes the dashboard", async (type) => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mockedApiRequest.mockResolvedValueOnce({ message: "Operação concluída." });
    const { result } = renderHook(() => useAccountOperations(refresh));

    act(() => result.current.setAmount("150.00"));
    await act(async () => result.current.handleOperation(type));

    expect(mockedApiRequest).toHaveBeenCalledWith(
      `/accounts/${type}`,
      {
        method: "POST",
        body: JSON.stringify({ amount: "150.00" }),
      },
      "test-token",
    );
    expect(result.current.message).toBe("Operação concluída.");
    expect(result.current.amount).toBe("");
    expect(refresh).toHaveBeenCalledOnce();
    expect(result.current.operationLoading).toBe(false);
  });

  it("uses the operation-specific success message when the API omits one", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mockedApiRequest.mockResolvedValueOnce({});
    const { result } = renderHook(() => useAccountOperations(refresh));

    act(() => result.current.setAmount("25"));
    await act(async () => result.current.handleOperation("withdraw"));

    expect(result.current.message).toBe("Saque realizado com sucesso!");
  });

  it("reports a missing session without calling the API", async () => {
    localStorage.removeItem("silver_token");
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useAccountOperations(refresh));

    act(() => result.current.setAmount("25"));
    await act(async () => result.current.handleOperation("deposit"));

    expect(result.current.error).toBe("Sessão não encontrada. Faça login novamente.");
    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  it("exposes API errors and resets the loading state", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha na API"));
    const { result } = renderHook(() => useAccountOperations(refresh));

    act(() => result.current.setAmount("25"));
    await act(async () => result.current.handleOperation("deposit"));

    expect(result.current.error).toBe("Falha na API");
    expect(result.current.operationLoading).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });
});
