const env = require("./config/env");
const { connectDatabase } = require("./config/prisma");
const app = require("./index");

async function startServer() {
  try {
    await connectDatabase();
    console.log("PostgreSQL (Prisma) terhubung dengan sukses.");

    const server = app.listen(env.port, () => {
      console.log(`Savers Web Service aktif di http://localhost:${env.port}/api/health [${env.nodeEnv}]`);
    });

    process.on("SIGTERM", () => {
      console.log("Menerima SIGTERM, menutup server dengan aman...");
      server.close(() => process.exit(0));
    });
  } catch (error) {
    console.error("Gagal menjalankan server Savers:", error.message);
    process.exit(1);
  }
}

startServer();
