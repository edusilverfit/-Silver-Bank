const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001/api";

function createRequestFingerprint(value: string): string {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return (hash >>> 0).toString(16);
}

export async function apiRequest(
  endpoint: string,
  options: RequestInit = {},
  token?: string
) {
  const method = (options.method || "GET").toUpperCase();
  const isFinancialOperation =
    method === "POST" &&
    /^\/accounts\/(deposit|withdraw|transfer|pix)$/.test(endpoint);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(token && {
      Authorization: `Bearer ${token}`,
    }),
    ...(options.headers as Record<string, string> | undefined),
  };

  let idempotencyStorageKey: string | null = null;

  if (isFinancialOperation && typeof window !== "undefined") {
    const body = typeof options.body === "string" ? options.body : "";
    const fingerprint = createRequestFingerprint(`${endpoint}:${body}`);
    idempotencyStorageKey = `silver-bank:idempotency:${fingerprint}`;

    let idempotencyKey = window.sessionStorage.getItem(idempotencyStorageKey);

    if (!idempotencyKey) {
      idempotencyKey = crypto.randomUUID();
      window.sessionStorage.setItem(idempotencyStorageKey, idempotencyKey);
    }

    headers["Idempotency-Key"] = idempotencyKey;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Erro na comunicação com o servidor.");
  }

  if (idempotencyStorageKey) {
    window.sessionStorage.removeItem(idempotencyStorageKey);
  }

  return data;
}
