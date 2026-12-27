const env = require("../config/env");

/**
 * SRS NFR-SEC-4:
 * Fixed-window rate limiter per IP (menggunakan req.ip yang aman dari spoofing X-Forwarded-For)
 * dengan pembersihan otomatis entri kedaluwarsa agar memori tidak membengkak.
 */
function createRateLimiter({ max, windowSec, keyPrefix = "rl" }) {
  const store = new Map();
  const windowMs = windowSec * 1000;

  const middleware = (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();

    if (store.size > 1000) {
      for (const [k, v] of store.entries()) {
        if (now >= v.resetAt) store.delete(k);
      }
    }

    let entry = store.get(key);
    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      store.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, max - entry.count);
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > max) {
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        code: "RATE_LIMIT_EXCEEDED",
        message: `Terlalu banyak permintaan. Silakan coba lagi dalam ${retryAfterSec} detik.`,
        retryAfterSeconds: retryAfterSec,
      });
    }

    return next();
  };

  middleware.resetStore = () => store.clear();
  return middleware;
}

const authRateLimiter = createRateLimiter({
  max: env.authRateLimitMax,
  windowSec: env.authRateLimitWindowSec,
  keyPrefix: "auth",
});

const apiRateLimiter = createRateLimiter({
  max: env.apiRateLimitMax,
  windowSec: env.apiRateLimitWindowSec,
  keyPrefix: "api",
});

module.exports = {
  createRateLimiter,
  authRateLimiter,
  apiRateLimiter,
};
