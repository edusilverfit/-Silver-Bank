import { afterEach, describe, expect, test, vi } from "vitest";
import { apiRequest } from "./api";

function makeResponse(body: unknown, status: number): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe("apiRequest", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("envia JSON e retorna os dados da resposta", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      makeResponse({ success: true, token: "token-1" }, 200),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "cliente@example.com" }),
      }),
    ).resolves.toEqual({ success: true, token: "token-1" });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/auth/login"),
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
        }),
      }),
    );
  });

  test("inclui o token de autenticação quando informado", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      makeResponse({ success: true }, 200),
    );
    vi.stubGlobal("fetch", fetchMock);

    await apiRequest("/accounts", {}, "token-abc");

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer token-abc",
        }),
      }),
    );
  });

  test("lança mensagem retornada pela API em respostas de erro", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      makeResponse({ message: "Saldo insuficiente" }, 409),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest("/accounts/withdraw")).rejects.toThrow(
      "Saldo insuficiente",
    );
  });

  test("usa mensagem padrão quando resposta de erro não possui mensagem", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      makeResponse({}, 500),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest("/accounts")).rejects.toThrow(
      "Erro na comunicação com o servidor.",
    );
  });
});
