const categoryService = require("../services/categoryService");
const { sendSuccess, sendCreated } = require("../utils/response");

async function listCategories(req, res, next) {
  try {
    const data = await categoryService.list(req.user.id, req.query);
    return sendSuccess(res, "Daftar kategori berhasil dimuat.", data, { total: data.length });
  } catch (error) {
    return next(error);
  }
}

async function getCategory(req, res, next) {
  try {
    const data = await categoryService.getById(req.user.id, req.params.id);
    return sendSuccess(res, "Detail kategori berhasil dimuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function createCategory(req, res, next) {
  try {
    const data = await categoryService.create(req.user.id, req.body);
    return sendCreated(res, "Kategori pribadi berhasil dibuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function updateCategory(req, res, next) {
  try {
    const data = await categoryService.update(req.user.id, req.params.id, req.body);
    return sendSuccess(res, "Kategori pribadi berhasil diperbarui.", data);
  } catch (error) {
    return next(error);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const data = await categoryService.remove(req.user.id, req.params.id);
    return sendSuccess(res, "Kategori pribadi berhasil dihapus.", data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
};
