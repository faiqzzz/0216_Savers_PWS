const reportService = require("../services/reportService");
const { sendSuccess } = require("../utils/response");

async function getReportSummary(req, res, next) {
  try {
    const data = await reportService.getHistoricalSummary(req.user.id, req.query);
    return sendSuccess(res, "Snapshot laporan historis berhasil dimuat.", data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getReportSummary,
};
