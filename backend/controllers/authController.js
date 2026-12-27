const authService = require("../services/authService");
const { sendSuccess, sendCreated } = require("../utils/response");

async function register(req, res, next) {
  try {
    const result = await authService.register(req.body);
    return sendCreated(res, "Registrasi akun Savers berhasil.", result);
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const result = await authService.login(req.body);
    return sendSuccess(res, "Login berhasil.", result);
  } catch (error) {
    return next(error);
  }
}

async function refresh(req, res, next) {
  try {
    const result = await authService.refresh(req.body);
    return sendSuccess(res, "Token berhasil diperbarui (Refresh Token Rotation).", result);
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    const result = await authService.logout(req.body);
    return sendSuccess(res, "Logout berhasil. Refresh token telah dicabut.", result);
  } catch (error) {
    return next(error);
  }
}

async function switchPlan(req, res, next) {
  try {
    const result = await authService.switchPlan(req.user.id, req.body.role);
    return sendSuccess(
      res,
      `Simulasi perubahan paket ke ${req.body.role} berhasil. Token sesi telah dirotasi.`,
      result
    );
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  switchPlan,
};
