const AppError = require("../utils/AppError");
const userRepository = require("../repositories/userRepository");

function formatProfile(user) {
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

async function getProfile(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError("Profil pengguna tidak ditemukan.", 404, "USER_NOT_FOUND");
  }
  return formatProfile(user);
}

async function updateProfile(userId, payload) {
  const data = {};
  if (payload.name !== undefined) data.name = payload.name.trim();
  if (payload.preferences !== undefined) data.preferences = payload.preferences;

  const updated = await userRepository.updateById(userId, data);
  return formatProfile(updated);
}

module.exports = {
  getProfile,
  updateProfile,
};
