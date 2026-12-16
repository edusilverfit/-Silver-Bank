import { createRateLimiter } from "./rateLimitFactory.js";

const windowMs = 15 * 60 * 1000;

const recoveryLimitMessage = {
  success: false,
  message: "Muitas tentativas de recuperação de senha. Aguarde 15 minutos e tente novamente.",
};

export function createForgotPasswordLimiter() {
  return createRateLimiter({
    windowMs,
    limit: 3,
    message: recoveryLimitMessage,
  });
}

export function createResetPasswordLimiter() {
  return createRateLimiter({
    windowMs,
    limit: 5,
    message: recoveryLimitMessage,
  });
}

export const forgotPasswordLimiter = createForgotPasswordLimiter();
export const resetPasswordLimiter = createResetPasswordLimiter();
