import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import type { VirtualCard } from "../types/dashboard";
import { useVirtualCard } from "./useVirtualCard";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

const card: VirtualCard = {
  id: "card-1",
  lastFour: "1234",
  holderName: "TEST USER",
  expiryMonth: 12,
  expiryYear: 2030,
  status: "ACTIVE",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("useVirtualCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("silver_token", "test-token");
  });

  it("loads the virtual card", async () => {
    mockedApiRequest.mockResolvedValueOnce({ card });

    const { result } = renderHook(() => useVirtualCard());

    await act(async () => {
      await result.current.loadVirtualCard();
    });

    expect(mockedApiRequest).toHaveBeenCalledWith("/virtual-card", {}, "test-token");
    expect(result.current.virtualCard).toEqual(card);
    expect(result.current.virtualCardLoading).toBe(false);
    expect(result.current.virtualCardError).toBe("");
  });

  it("reports a missing session when loading the card", async () => {
    localStorage.removeItem("silver_token");
    const { result } = renderHook(() => useVirtualCard());

    await act(async () => {
      await result.current.loadVirtualCard();
    });

    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.virtualCardError).toBe("Sessão expirada. Faça login novamente.");
    expect(result.current.virtualCardLoading).toBe(false);
  });

  it("blocks an active virtual card and exposes a success message", async () => {
    mockedApiRequest
      .mockResolvedValueOnce({ card })
      .mockResolvedValueOnce({ card: { ...card, status: "BLOCKED" } });

    const { result } = renderHook(() => useVirtualCard());

    await act(async () => {
      await result.current.loadVirtualCard();
    });
    await act(async () => {
      await result.current.handleToggleVirtualCard();
    });

    expect(mockedApiRequest).toHaveBeenLastCalledWith(
      "/virtual-card/block",
      { method: "PATCH" },
      "test-token",
    );
    expect(result.current.virtualCard?.status).toBe("BLOCKED");
    expect(result.current.virtualCardMessage).toBe("Cartão virtual bloqueado com sucesso.");
    expect(result.current.virtualCardActionLoading).toBe(false);
  });

  it("does not send an action when no virtual card is loaded", async () => {
    const { result } = renderHook(() => useVirtualCard());

    await act(async () => {
      await result.current.handleToggleVirtualCard();
    });

    expect(mockedApiRequest).not.toHaveBeenCalled();
  });

  it("exposes API errors when the card cannot be loaded", async () => {
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha na API"));
    const { result } = renderHook(() => useVirtualCard());

    await act(async () => {
      await result.current.loadVirtualCard();
    });

    expect(result.current.virtualCardError).toBe("Falha na API");
    expect(result.current.virtualCardLoading).toBe(false);
  });
});
