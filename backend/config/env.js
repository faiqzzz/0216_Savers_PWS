require("dotenv").config();

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: toInt(process.env.PORT, 4000),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
  databaseUrl: process.env.DATABASE_URL || "",
  jwtSecret: process.env.JWT_SECRET || "savers-dev-jwt-secret-change-in-production-32chars",
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  refreshTokenTtlDays: toInt(process.env.REFRESH_TOKEN_TTL_DAYS, 7),
  bcryptRounds: toInt(process.env.BCRYPT_ROUNDS, process.env.NODE_ENV === "test" ? 4 : 12),
  enablePlanSimulation:
    String(process.env.ENABLE_PLAN_SIMULATION || "true").toLowerCase() === "true",
  authRateLimitMax: toInt(process.env.AUTH_RATE_LIMIT_MAX, 10),
  authRateLimitWindowSec: toInt(process.env.AUTH_RATE_LIMIT_WINDOW_SEC, 60),
  apiRateLimitMax: toInt(process.env.API_RATE_LIMIT_MAX, 120),
  apiRateLimitWindowSec: toInt(process.env.API_RATE_LIMIT_WINDOW_SEC, 60),
  gatewaySecret: process.env.GATEWAY_SECRET || "",
  requireGatewaySecret:
    String(process.env.REQUIRE_GATEWAY_SECRET || "false").toLowerCase() === "true",
  openRouterApiKey: process.env.OPENROUTER_API_KEY || "",
  openRouterModel: process.env.OPENROUTER_MODEL || "openrouter/free",
  openRouterSiteUrl: process.env.OPENROUTER_SITE_URL || "http://localhost:3000",
  openRouterAppName: process.env.OPENROUTER_APP_NAME || "Savers Financial Assistant",
  supabaseUrl: (process.env.SUPABASE_URL || "").replace(/\/+$/, ""),
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET || "receipts",
};

if (env.nodeEnv === "production" && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error("FATAL: JWT_SECRET wajib diisi minimal 32 karakter pada environment production.");
}

module.exports = env;
