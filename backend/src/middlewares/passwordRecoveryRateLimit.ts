import rateLimit from "express-rate-limit";

const windowMs = 15 * 60 * 1000;

const recoveryLimitMessage = {
  success: false,
  message: "Muitas tentativas de recuperação de senha. Aguarde 15 minutos e tente novamente.",
};

export function createForgotPasswordLimiter() {
  return rateLimit({
    windowMs,
    limit: 3,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: recoveryLimitMessage,
  });
}

export function createResetPasswordLimiter() {
  return rateLimit({
    windowMs,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: recoveryLimitMessage,
  });
}

export const forgotPasswordLimiter = createForgotPasswordLimiter();
export const resetPasswordLimiter = createResetPasswordLimiter();
