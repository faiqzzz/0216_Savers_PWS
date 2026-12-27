const profileService = require("../services/profileService");
const { sendSuccess } = require("../utils/response");

async function getProfile(req, res, next) {
  try {
    const data = await profileService.getProfile(req.user.id);
    return sendSuccess(res, "Profil pengguna berhasil dimuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const data = await profileService.updateProfile(req.user.id, req.body);
    return sendSuccess(res, "Profil pengguna berhasil diperbarui.", data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getProfile,
  updateProfile,
};
