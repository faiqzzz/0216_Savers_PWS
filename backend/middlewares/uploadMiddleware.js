const path = require("path");
const multer = require("multer");
const AppError = require("../utils/AppError");

// Gunakan memoryStorage agar file dapat diteruskan langsung ke Supabase Storage
// (permanen di serverless) atau fallback ke disk lokal saat development/testing.
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedExt = /\.(jpeg|jpg|png)$/i;
  const allowedMime = /^image\/(jpeg|jpg|png)$/i;

  if (allowedExt.test(path.extname(file.originalname)) && allowedMime.test(file.mimetype)) {
    return cb(null, true);
  }

  return cb(
    new AppError(
      "Hanya file gambar berformat JPG, JPEG, atau PNG yang diperbolehkan.",
      400,
      "INVALID_FILE_TYPE"
    )
  );
};

const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB
  },
});

module.exports = uploadMiddleware;
