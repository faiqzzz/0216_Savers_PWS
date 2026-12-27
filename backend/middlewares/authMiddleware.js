const AppError = require("../utils/AppError");
const { verifyAccessToken } = require("../utils/token");

function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return next(
        new AppError(
          "Header Authorization tidak ditemukan. Silakan login terlebih dahulu.",
          401,
          "AUTH_HEADER_MISSING"
        )
      );
    }

    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
      return next(
        new AppError(
          "Format Authorization tidak valid. Gunakan format: Bearer <access_token>.",
          401,
          "AUTH_FORMAT_INVALID"
        )
      );
    }

    const decoded = verifyAccessToken(parts[1]);
    req.user = {
      id: decoded.user_id || decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };

    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return next(
        new AppError(
          "Access token sudah kedaluwarsa. Silakan perbarui sesi melalui /api/auth/refresh.",
          401,
          "TOKEN_EXPIRED"
        )
      );
    }

    return next(
      new AppError(
        "Token autentikasi tidak valid. Silakan login kembali.",
        401,
        "TOKEN_INVALID"
      )
    );
  }
}

module.exports = authMiddleware;
