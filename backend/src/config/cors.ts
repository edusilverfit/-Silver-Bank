const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "https://frontend-eduardo-akere.vercel.app",
  "https://frontend-alpha-henna-bbpds6rrf9.vercel.app",
  "https://frontend-git-main-eduardo-akere.vercel.app",
];

const VERCEL_PREVIEW_ORIGIN =
  /^https:\/\/frontend-[a-z0-9-]+-eduardo-akere\.vercel\.app$/;

export function getAllowedOrigins(
  configuredOrigins = process.env.CORS_ORIGIN,
): string[] {
  if (!configuredOrigins?.trim()) {
    return DEFAULT_ALLOWED_ORIGINS;
  }

  return configuredOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function isAllowedOrigin(
  origin: string,
  allowedOrigins = getAllowedOrigins(),
): boolean {
  return allowedOrigins.includes(origin) || VERCEL_PREVIEW_ORIGIN.test(origin);
}
