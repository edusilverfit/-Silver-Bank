import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import type { Transaction } from "../types/dashboard";
import { useDashboardTransactions } from "./useDashboardTransactions";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

const transaction: Transaction = {
  id: "transaction-1",
  type: "DEPOSIT",
  status: "COMPLETED",
  amount: "100.00",
  description: "Depósito",
  createdAt: "2026-12-16T12:00:00.000Z",
  fromAccountId: null,
  toAccountId: "account-1",
};

const pagination = { page: 1, limit: 10, total: 1, totalPages: 1 };

describe("useDashboardTransactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("silver_token", "test-token");
  });

  it("loads transactions and pagination from the statement endpoint", async () => {
    mockedApiRequest.mockResolvedValueOnce({
      transactions: [transaction],
      pagination,
    });
    const { result } = renderHook(() => useDashboardTransactions());

    await act(async () => {
      await result.current.loadTransactions();
    });

    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/accounts/statement?page=1",
      {},
      "test-token",
    );
    expect(result.current.transactions).toEqual([transaction]);
    expect(result.current.pagination).toEqual(pagination);
    expect(result.current.transactionsLoading).toBe(false);
    expect(result.current.transactionsError).toBe("");
  });

  it("applies page, type, period and trimmed search parameters", async () => {
    mockedApiRequest.mockResolvedValueOnce({ transactions: [], pagination });
    const { result } = renderHook(() => useDashboardTransactions());

    await act(async () => {
      await result.current.loadTransactions({
        page: 3,
        filter: "PIX",
        period: "TODAY",
        search: "  aluguel  ",
      });
    });

    const [endpoint, , token] = mockedApiRequest.mock.calls[0];
    const url = new URL(endpoint, "http://localhost");
    expect(url.searchParams.get("page")).toBe("3");
    expect(url.searchParams.get("type")).toBe("PIX");
    expect(url.searchParams.get("search")).toBe("aluguel");
    expect(url.searchParams.get("startDate")).toBeTruthy();
    expect(token).toBe("test-token");
  });

  it("reports a missing session and rethrows the error", async () => {
    localStorage.removeItem("silver_token");
    const { result } = renderHook(() => useDashboardTransactions());

    await act(async () => {
      await expect(result.current.loadTransactions()).rejects.toThrow(
        "Sessão não encontrada. Faça login novamente.",
      );
    });

    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.transactionsError).toBe(
      "Sessão não encontrada. Faça login novamente.",
    );
    expect(result.current.transactionsLoading).toBe(false);
  });

  it("exposes API errors without discarding the error message", async () => {
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha no extrato"));
    const { result } = renderHook(() => useDashboardTransactions());

    await act(async () => {
      await expect(result.current.loadTransactions()).rejects.toThrow(
        "Falha no extrato",
      );
    });

    expect(result.current.transactionsError).toBe("Falha no extrato");
    expect(result.current.transactionsLoading).toBe(false);
  });
});
