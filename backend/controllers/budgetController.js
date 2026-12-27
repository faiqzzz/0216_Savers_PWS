const budgetService = require("../services/budgetService");
const { sendSuccess, sendCreated } = require("../utils/response");

async function listBudgets(req, res, next) {
  try {
    const data = await budgetService.list(req.user.id, req.query);
    return sendSuccess(res, "Daftar anggaran bulanan berhasil dimuat.", data, { total: data.length });
  } catch (error) {
    return next(error);
  }
}

async function getBudget(req, res, next) {
  try {
    const data = await budgetService.getById(req.user.id, req.params.id);
    return sendSuccess(res, "Detail anggaran bulanan berhasil dimuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function createBudget(req, res, next) {
  try {
    const data = await budgetService.create(req.user.id, req.body);
    return sendCreated(res, "Anggaran bulanan berhasil dibuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function updateBudget(req, res, next) {
  try {
    const data = await budgetService.update(req.user.id, req.params.id, req.body);
    return sendSuccess(res, "Anggaran bulanan berhasil diperbarui.", data);
  } catch (error) {
    return next(error);
  }
}

async function deleteBudget(req, res, next) {
  try {
    const data = await budgetService.remove(req.user.id, req.params.id);
    return sendSuccess(res, "Anggaran bulanan berhasil dihapus.", data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listBudgets,
  getBudget,
  createBudget,
  updateBudget,
  deleteBudget,
};
