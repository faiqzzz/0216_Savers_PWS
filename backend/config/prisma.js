const { PrismaClient } = require("@prisma/client");

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.__saversPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__saversPrisma = prisma;
}

async function connectDatabase() {
  await prisma.$connect();
  return prisma;
}

module.exports = { prisma, connectDatabase };
