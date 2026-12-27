const multer = require("multer");
const env = require("../config/env");
const AppError = require("../utils/AppError");
const { sendError } = require("../utils/response");

function notFoundMiddleware(req, res, next) {
  return next(
    new AppError(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`, 404, "NOT_FOUND")
  );
}

// eslint-disable-next-line no-unused-vars
function errorMiddleware(err, req, res, next) {
  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode, err.code, err.details);
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return sendError(
        res,
        "Ukuran file terlalu besar. Maksimal ukuran file adalah 2 MB.",
        400,
        "FILE_TOO_LARGE"
      );
    }
    return sendError(res, `Gagal mengunggah file: ${err.message}`, 400, "UPLOAD_ERROR");
  }

  if (err && err.type === "entity.parse.failed") {
    return sendError(
      res,
      "Format JSON pada body request tidak valid. Periksa sintaks JSON Anda.",
      400,
      "INVALID_JSON"
    );
  }

  // Sequelize & PostgreSQL known errors
  if (err && (err.name === "SequelizeUniqueConstraintError" || err.parent?.code === "23505")) {
    return sendError(
      res,
      "Data duplikat terdeteksi. Gunakan nilai unik yang belum terdaftar.",
      409,
      "CONFLICT_DUPLICATE"
    );
  }

  if (err && (err.name === "SequelizeForeignKeyConstraintError" || err.parent?.code === "23503")) {
    return sendError(
      res,
      "Operasi ditolak karena data masih direferensikan oleh entitas lain (ON DELETE RESTRICT).",
      409,
      "CONFLICT_REFERENTIAL_INTEGRITY"
    );
  }

  if (env.nodeEnv !== "test") {
    console.error("[UnhandledError]", err);
  }

  return sendError(
    res,
    "Terjadi kesalahan internal pada server. Silakan coba beberapa saat lagi.",
    500,
    "INTERNAL_ERROR"
  );
}

module.exports = {
  notFoundMiddleware,
  errorMiddleware,
};
