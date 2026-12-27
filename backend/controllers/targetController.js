const targetService = require("../services/targetService");
const { sendSuccess, sendCreated } = require("../utils/response");

async function listTargets(req, res, next) {
  try {
    const data = await targetService.list(req.user.id, req.query);
    return sendSuccess(res, "Daftar target tabungan berhasil dimuat.", data, { total: data.length });
  } catch (error) {
    return next(error);
  }
}

async function getTarget(req, res, next) {
  try {
    const data = await targetService.getById(req.user.id, req.params.id);
    return sendSuccess(res, "Detail target tabungan berhasil dimuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function createTarget(req, res, next) {
  try {
    const data = await targetService.create(req.user.id, req.body);
    return sendCreated(res, "Target tabungan berhasil dibuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function updateTarget(req, res, next) {
  try {
    const data = await targetService.update(req.user.id, req.params.id, req.body);
    return sendSuccess(res, "Target tabungan berhasil diperbarui.", data);
  } catch (error) {
    return next(error);
  }
}

async function deleteTarget(req, res, next) {
  try {
    const data = await targetService.remove(req.user.id, req.params.id);
    return sendSuccess(res, "Target tabungan berhasil dihapus.", data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listTargets,
  getTarget,
  createTarget,
  updateTarget,
  deleteTarget,
};
