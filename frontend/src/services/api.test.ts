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

  test("reutiliza a chave de idempotência quando uma operação financeira falha", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(makeResponse({ message: "Falha temporária" }, 503))
      .mockResolvedValueOnce(makeResponse({ success: true }, 200));
    const randomUUID = vi.fn().mockReturnValue("idempotency-retry-key");

    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("crypto", {
      subtle: {
        digest: vi.fn().mockResolvedValue(new Uint8Array(32).buffer),
      },
      randomUUID,
    });

    const options = {
      method: "POST",
      body: JSON.stringify({ amount: 100 }),
    };

    await expect(apiRequest("/accounts/deposit", options)).rejects.toThrow(
      "Falha temporária",
    );
    await apiRequest("/accounts/deposit", options);

    const firstHeaders = fetchMock.mock.calls[0][1]?.headers as Record<string, string>;
    const secondHeaders = fetchMock.mock.calls[1][1]?.headers as Record<string, string>;

    expect(firstHeaders["Idempotency-Key"]).toBe("idempotency-retry-key");
    expect(secondHeaders["Idempotency-Key"]).toBe("idempotency-retry-key");
    expect(randomUUID).toHaveBeenCalledTimes(1);
  });

  test("remove a chave de idempotência após uma operação financeira bem-sucedida", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(makeResponse({ success: true }, 200));
    const randomUUID = vi
      .fn()
      .mockReturnValueOnce("idempotency-key-1")
      .mockReturnValueOnce("idempotency-key-2");

    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("crypto", {
      subtle: {
        digest: vi.fn().mockResolvedValue(new Uint8Array(32).buffer),
      },
      randomUUID,
    });

    const options = {
      method: "POST",
      body: JSON.stringify({ amount: 100 }),
    };

    await apiRequest("/accounts/withdraw", options);
    await apiRequest("/accounts/withdraw", options);

    const firstHeaders = fetchMock.mock.calls[0][1]?.headers as Record<string, string>;
    const secondHeaders = fetchMock.mock.calls[1][1]?.headers as Record<string, string>;

    expect(firstHeaders["Idempotency-Key"]).toBe("idempotency-key-1");
    expect(secondHeaders["Idempotency-Key"]).toBe("idempotency-key-2");
    expect(randomUUID).toHaveBeenCalledTimes(2);
  });

});
