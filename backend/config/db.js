const pg = require("pg");
const { Sequelize } = require("sequelize");
const env = require("./env");

// Bersihkan parameter sslmode dari URI karena Sequelize + pg mengatur SSL lewat dialectOptions
const rawUrl = (env.databaseUrl || "postgresql://postgres:postgres@localhost:5432/savers_db").replace(
  /[?&]sslmode=[^&]+/g,
  ""
);
const useSsl =
  /supabase\.co|supabase\.com|neon\.tech|sslmode=/i.test(env.databaseUrl || "") ||
  env.nodeEnv === "production";

const sequelize = new Sequelize(rawUrl, {
  dialect: "postgres",
  dialectModule: pg,
  logging: false,
  dialectOptions: useSsl
    ? {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      }
    : {},
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
});

async function connectDatabase() {
  await sequelize.authenticate();
  return sequelize;
}

module.exports = {
  sequelize,
  connectDatabase,
};
