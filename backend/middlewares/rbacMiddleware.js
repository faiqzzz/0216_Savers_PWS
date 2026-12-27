const AppError = require("../utils/AppError");
const userRepository = require("../repositories/userRepository");

function requireRole(...allowedRoles) {
  return async (req, res, next) => {
    try {
      if (!req.user || !req.user.id) {
        return next(
          new AppError("Autentikasi diperlukan untuk mengakses resource ini.", 401, "UNAUTHORIZED")
        );
      }

      // Cek role & is_active langsung ke PostgreSQL (SRS FR-AUTH-5)
      const user = await userRepository.findRoleStatusById(req.user.id);
      if (!user || !user.isActive) {
        return next(
          new AppError(
            "Akun tidak ditemukan atau sedang nonaktif. Silakan login ulang.",
            401,
            "ACCOUNT_INACTIVE"
          )
        );
      }

      req.user.role = user.role;

      if (!allowedRoles.includes(user.role)) {
        return next(
          new AppError(
            `Akses ditolak. Fitur ini hanya tersedia untuk peran: ${allowedRoles.join(", ")}.`,
            403,
            "FORBIDDEN_ROLE"
          )
        );
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

const requirePro = requireRole("PRO");

module.exports = {
  requireRole,
  requirePro,
};
