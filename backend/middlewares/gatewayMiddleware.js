const crypto = require("crypto");
const env = require("../config/env");
const AppError = require("../utils/AppError");

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Memverifikasi header x-gateway-secret saat request datang melalui Vercel Middleware Gateway,
 * dan mewajibkannya di seluruh route non-/health apabila REQUIRE_GATEWAY_SECRET=true.
 */
function gatewaySecretMiddleware(req, res, next) {
  if (req.path === "/health") return next();

  const incomingSecret = req.headers["x-gateway-secret"];
  const fromGateway = Boolean(req.headers["x-gateway-proxy"]);

  if (env.requireGatewaySecret || (fromGateway && env.gatewaySecret)) {
    if (!incomingSecret || !safeEqual(incomingSecret, env.gatewaySecret)) {
      return next(
        new AppError(
          "Akses ditolak: verifikasi secret Gateway gagal.",
          403,
          "INVALID_GATEWAY_SECRET"
        )
      );
    }
  }

  return next();
}

module.exports = gatewaySecretMiddleware;
