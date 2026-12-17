import { rateLimit, type Options } from "express-rate-limit";

type RateLimitConfig = Pick<Options, "windowMs" | "limit" | "message">;

export function createRateLimiter(config: RateLimitConfig) {
  return rateLimit({
    ...config,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  });
}
