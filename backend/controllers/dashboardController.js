const dashboardService = require("../services/dashboardService");
const { sendSuccess } = require("../utils/response");

async function getDashboard(req, res, next) {
  try {
    const data = await dashboardService.getSummary(req.user.id);
    return sendSuccess(res, "Ringkasan dashboard finansial berhasil dimuat.", data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getDashboard,
};
