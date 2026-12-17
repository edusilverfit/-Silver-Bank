import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../services/api";
import type { SecurityActivity } from "../types/dashboard";
import { useSecurityActivities } from "./useSecurityActivities";

vi.mock("../services/api", () => ({
  apiRequest: vi.fn(),
}));

const mockedApiRequest = vi.mocked(apiRequest);

const activity: SecurityActivity = {
  id: "activity-1",
  type: "LOGIN",
  description: "Login realizado com sucesso.",
  createdAt: "2026-12-16T12:00:00.000Z",
  userId: "user-1",
};

describe("useSecurityActivities", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("silver_token", "test-token");
  });

  it("loads security activities", async () => {
    mockedApiRequest.mockResolvedValueOnce({ activities: [activity] });
    const { result } = renderHook(() => useSecurityActivities());

    await act(async () => {
      await result.current.loadSecurityActivities();
    });

    expect(mockedApiRequest).toHaveBeenCalledWith(
      "/security-activities",
      {},
      "test-token",
    );
    expect(result.current.securityActivities).toEqual([activity]);
    expect(result.current.securityLoading).toBe(false);
    expect(result.current.securityError).toBe("");
  });

  it("reports a missing session without calling the API", async () => {
    localStorage.removeItem("silver_token");
    const { result } = renderHook(() => useSecurityActivities());

    await act(async () => {
      await result.current.loadSecurityActivities();
    });

    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.securityError).toBe(
      "Sessão expirada. Faça login novamente.",
    );
    expect(result.current.securityLoading).toBe(false);
  });

  it("exposes API errors", async () => {
    mockedApiRequest.mockRejectedValueOnce(new Error("Falha na API"));
    const { result } = renderHook(() => useSecurityActivities());

    await act(async () => {
      await result.current.loadSecurityActivities();
    });

    expect(result.current.securityError).toBe("Falha na API");
    expect(result.current.securityLoading).toBe(false);
  });

  it("uses a fallback message for unknown errors", async () => {
    mockedApiRequest.mockRejectedValueOnce("unexpected");
    const { result } = renderHook(() => useSecurityActivities());

    await act(async () => {
      await result.current.loadSecurityActivities();
    });

    expect(result.current.securityError).toBe(
      "Não foi possível carregar o histórico de segurança.",
    );
  });
});
