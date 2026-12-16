import { createRateLimiter } from "./rateLimitFactory.js";

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const AUTH_REQUEST_LIMIT = 10;

const authRateLimit = createRateLimiter({
  windowMs: FIFTEEN_MINUTES,
  limit: AUTH_REQUEST_LIMIT,
  message: {
    success: false,
    message: "Muitas tentativas. Aguarde 15 minutos e tente novamente.",
  },
});

export default authRateLimit;
