import rateLimit from "express-rate-limit";

// Strict limiter for auth endpoints to reduce brute-force attempts.
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Please try again later." }
});

// General API limiter to protect backend resources from abuse.
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 250,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Rate limit exceeded. Please retry later." }
});
