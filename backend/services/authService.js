const bcrypt = require("bcrypt");
const env = require("../config/env");
const { sequelize } = require("../config/db");
const AppError = require("../utils/AppError");
const {
  signAccessToken,
  generateRefreshToken,
  hashToken,
  getRefreshTokenExpiryDate,
} = require("../utils/token");
const userRepository = require("../repositories/userRepository");
const refreshTokenRepository = require("../repositories/refreshTokenRepository");

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    is_active: user.isActive,
    preferences: user.preferences,
    created_at: user.createdAt,
  };
}

async function register({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await userRepository.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new AppError(
      "Alamat email sudah terdaftar. Gunakan email lain atau silakan login.",
      409,
      "EMAIL_ALREADY_EXISTS"
    );
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const rawRefreshToken = generateRefreshToken();
  const tokenHash = hashToken(rawRefreshToken);
  const expiresAt = getRefreshTokenExpiryDate();

  const user = await sequelize.transaction(async (tx) => {
    const createdUser = await userRepository.create(
      {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: "STANDARD",
        isActive: true,
        preferences: { currency: "IDR", theme: "light" },
      },
      tx
    );

    await refreshTokenRepository.create(
      {
        userId: createdUser.id,
        tokenHash,
        expiresAt,
      },
      tx
    );

    return createdUser;
  });

  const accessToken = signAccessToken(user);

  return {
    user: sanitizeUser(user),
    access_token: accessToken,
    refresh_token: rawRefreshToken,
    token_type: "Bearer",
    expires_in: env.jwtAccessExpiresIn,
  };
}

async function login({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findByEmail(normalizedEmail);

  if (!user || !user.isActive) {
    throw new AppError(
      "Email atau kata sandi salah, atau akun tidak aktif.",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError(
      "Email atau kata sandi salah, atau akun tidak aktif.",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  const rawRefreshToken = generateRefreshToken();
  const tokenHash = hashToken(rawRefreshToken);
  const expiresAt = getRefreshTokenExpiryDate();

  await refreshTokenRepository.create({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  const accessToken = signAccessToken(user);

  return {
    user: sanitizeUser(user),
    access_token: accessToken,
    refresh_token: rawRefreshToken,
    token_type: "Bearer",
    expires_in: env.jwtAccessExpiresIn,
  };
}

async function refresh({ refresh_token: rawRefreshToken }) {
  const tokenHash = hashToken(rawRefreshToken);
  const storedToken = await refreshTokenRepository.findByTokenHash(tokenHash);

  if (!storedToken) {
    throw new AppError("Refresh token tidak valid atau tidak dikenal.", 401, "INVALID_REFRESH_TOKEN");
  }

  // Deteksi replay attack: jika token lama yang sudah dicabut dipakai ulang, cabut semua sesi user
  if (storedToken.revokedAt !== null) {
    await refreshTokenRepository.revokeAllActiveForUser(storedToken.userId);
    throw new AppError(
      "Terdeteksi penggunaan ulang refresh token yang telah dicabut. Seluruh sesi aktif Anda telah dicabut demi keamanan.",
      401,
      "REFRESH_TOKEN_REUSE_DETECTED"
    );
  }

  if (new Date(storedToken.expiresAt) <= new Date()) {
    throw new AppError(
      "Refresh token sudah kedaluwarsa. Silakan login kembali.",
      401,
      "REFRESH_TOKEN_EXPIRED"
    );
  }

  if (!storedToken.user || !storedToken.user.isActive) {
    throw new AppError("Akun tidak aktif. Silakan hubungi administrator.", 401, "ACCOUNT_INACTIVE");
  }

  const nextRawRefreshToken = generateRefreshToken();
  const nextTokenHash = hashToken(nextRawRefreshToken);
  const nextExpiresAt = getRefreshTokenExpiryDate();

  await sequelize.transaction(async (tx) => {
    await refreshTokenRepository.revokeById(storedToken.id, tx);
    await refreshTokenRepository.create(
      {
        userId: storedToken.user.id,
        tokenHash: nextTokenHash,
        expiresAt: nextExpiresAt,
      },
      tx
    );
  });

  const accessToken = signAccessToken(storedToken.user);

  return {
    user: {
      id: storedToken.user.id,
      name: storedToken.user.name,
      email: storedToken.user.email,
      role: storedToken.user.role,
    },
    access_token: accessToken,
    refresh_token: nextRawRefreshToken,
    token_type: "Bearer",
    expires_in: env.jwtAccessExpiresIn,
  };
}

async function logout({ refresh_token: rawRefreshToken }) {
  const tokenHash = hashToken(rawRefreshToken);
  const storedToken = await refreshTokenRepository.findByTokenHash(tokenHash);

  if (!storedToken) {
    throw new AppError("Refresh token tidak ditemukan.", 404, "TOKEN_NOT_FOUND");
  }

  if (storedToken.revokedAt === null) {
    await refreshTokenRepository.revokeById(storedToken.id);
  }

  return { revoked: true };
}

async function switchPlan(userId, targetRole) {
  if (!env.enablePlanSimulation) {
    throw new AppError(
      "Fitur simulasi perubahan paket dinonaktifkan pada environment production.",
      403,
      "PLAN_SIMULATION_DISABLED"
    );
  }

  const rawRefreshToken = generateRefreshToken();
  const tokenHash = hashToken(rawRefreshToken);
  const expiresAt = getRefreshTokenExpiryDate();

  const updatedUser = await sequelize.transaction(async (tx) => {
    const existing = await userRepository.findRoleStatusById(userId, tx);
    if (!existing || !existing.isActive) {
      throw new AppError("Akun pengguna tidak ditemukan atau nonaktif.", 401, "ACCOUNT_INACTIVE");
    }

    const updated = await userRepository.updateById(userId, { role: targetRole }, tx);
    await refreshTokenRepository.revokeAllActiveForUser(userId, tx);
    await refreshTokenRepository.create({ userId, tokenHash, expiresAt }, tx);

    return updated;
  });

  const accessToken = signAccessToken(updatedUser);

  return {
    user: sanitizeUser(updatedUser),
    access_token: accessToken,
    refresh_token: rawRefreshToken,
    token_type: "Bearer",
    expires_in: env.jwtAccessExpiresIn,
  };
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  switchPlan,
};
