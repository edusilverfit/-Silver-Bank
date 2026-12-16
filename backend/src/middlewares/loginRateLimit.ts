import rateLimit from "express-rate-limit";

export function createLoginLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Muitas tentativas de login. Aguarde 15 minutos e tente novamente.",
    },
  });
}

const loginLimiter = createLoginLimiter();

export default loginLimiter;
