const fs = require("fs");
const path = require("path");
const multer = require("multer");
const AppError = require("../utils/AppError");

const uploadDir = process.env.VERCEL
  ? path.join("/tmp", "uploads")
  : path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  },
});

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
