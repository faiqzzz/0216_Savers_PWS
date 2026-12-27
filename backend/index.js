const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const env = require("./config/env");
const swaggerDocs = require("./docs/swagger");
const gatewaySecretMiddleware = require("./middlewares/gatewayMiddleware");
const { apiRateLimiter } = require("./middlewares/rateLimitMiddleware");
const { notFoundMiddleware, errorMiddleware } = require("./middlewares/errorMiddleware");
const apiRoutes = require("./routes/api");

const app = express();

// Hanya percaya header proxy dari loopback (Nginx lokal di VPS), cegah spoofing X-Forwarded-For
app.set("trust proxy", "loopback");

// Swagger UI (/api-docs) dan OpenAPI spec (/openapi.json) dapat diakses tanpa login & tanpa CSP block CDN
app.use(swaggerDocs);

app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin === "*" ? true : env.corsOrigin.split(",").map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv !== "test") {
  app.use(morgan("dev"));
}

// /uploads TIDAK dibuka publik secara statis; akses bukti transaksi hanya melalui endpoint terproteksi JWT
app.use("/api", gatewaySecretMiddleware, apiRateLimiter, apiRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

if (require.main === module && !process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`Savers REST API aktif di http://localhost:${env.port}/api/health`);
    console.log(`Swagger UI tersedia di http://localhost:${env.port}/api-docs`);
  });
}

module.exports = app;
