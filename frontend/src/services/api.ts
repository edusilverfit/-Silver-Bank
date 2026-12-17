const PRODUCTION_API_URL =
  "https://silver-bank-production.up.railway.app/api";

export function getApiBaseUrl(
  configuredUrl: string | undefined,
  isProduction: boolean,
): string {
  const fallbackUrl = isProduction
    ? PRODUCTION_API_URL
    : "http://localhost:3001/api";

  const normalizedUrl = configuredUrl ? configuredUrl.trim() : "";
  let baseUrl = normalizedUrl || fallbackUrl;

  while (baseUrl.endsWith("/")) {
    baseUrl = baseUrl.slice(0, -1);
  }

  return baseUrl;
}

const API_URL = getApiBaseUrl(
  import.meta.env.VITE_API_URL,
  import.meta.env.PROD,
);

export function buildApiUrl(endpoint: string): string {
  return `${API_URL}${endpoint}`;
}

async function createRequestFingerprint(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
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
    const fingerprint = await createRequestFingerprint(`${endpoint}:${body}`);
    idempotencyStorageKey = `silver-bank:idempotency:${fingerprint}`;

    let idempotencyKey = window.sessionStorage.getItem(idempotencyStorageKey);

    if (!idempotencyKey) {
      idempotencyKey = crypto.randomUUID();
      window.sessionStorage.setItem(idempotencyStorageKey, idempotencyKey);
    }

    headers["Idempotency-Key"] = idempotencyKey;
  }

  const response = await fetch(buildApiUrl(endpoint), {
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
