import { createRateLimiter } from "./rateLimitFactory.js";

export function createLoginLimiter() {
  return createRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: {
      success: false,
      message: "Muitas tentativas de login. Aguarde 15 minutos e tente novamente.",
    },
  });
}

const loginLimiter = createLoginLimiter();

export default loginLimiter;
