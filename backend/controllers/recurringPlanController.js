const recurringPlanService = require("../services/recurringPlanService");
const { sendSuccess, sendCreated } = require("../utils/response");

async function listPlans(req, res, next) {
  try {
    const data = await recurringPlanService.list(req.user.id, req.query);
    return sendSuccess(res, "Daftar rencana setoran berkala berhasil dimuat.", data, {
      total: data.length,
    });
  } catch (error) {
    return next(error);
  }
}

async function getPlan(req, res, next) {
  try {
    const data = await recurringPlanService.getById(req.user.id, req.params.id);
    return sendSuccess(res, "Detail rencana setoran berkala berhasil dimuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function createPlan(req, res, next) {
  try {
    const data = await recurringPlanService.create(req.user.id, req.body);
    return sendCreated(res, "Rencana setoran berkala berhasil dibuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function updatePlan(req, res, next) {
  try {
    const data = await recurringPlanService.update(req.user.id, req.params.id, req.body);
    return sendSuccess(res, "Rencana setoran berkala berhasil diperbarui.", data);
  } catch (error) {
    return next(error);
  }
}

async function advancePlan(req, res, next) {
  try {
    const data = await recurringPlanService.advanceSchedule(req.user.id, req.params.id);
    return sendSuccess(res, "Jadwal berikutnya berhasil dimajukan ke periode selanjutnya.", data);
  } catch (error) {
    return next(error);
  }
}

async function deletePlan(req, res, next) {
  try {
    const data = await recurringPlanService.remove(req.user.id, req.params.id);
    return sendSuccess(res, "Rencana setoran berkala berhasil dihapus.", data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listPlans,
  getPlan,
  createPlan,
  updatePlan,
  advancePlan,
  deletePlan,
};
