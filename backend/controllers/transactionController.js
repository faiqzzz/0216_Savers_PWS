const transactionService = require("../services/transactionService");
const storageService = require("../services/storageService");
const AppError = require("../utils/AppError");
const { sendSuccess, sendCreated } = require("../utils/response");

async function listTransactions(req, res, next) {
  try {
    const data = await transactionService.list(req.user.id, req.query);
    return sendSuccess(res, "Daftar transaksi berhasil dimuat.", data, { total: data.length });
  } catch (error) {
    return next(error);
  }
}

async function getTransaction(req, res, next) {
  try {
    const data = await transactionService.getById(req.user.id, req.params.id);
    return sendSuccess(res, "Detail transaksi berhasil dimuat.", data);
  } catch (error) {
    return next(error);
  }
}

async function createTransaction(req, res, next) {
  try {
    const data = await transactionService.create(req.user.id, req.body);
    return sendCreated(res, "Transaksi berhasil dicatat.", data);
  } catch (error) {
    return next(error);
  }
}

async function updateTransaction(req, res, next) {
  try {
    const data = await transactionService.update(req.user.id, req.params.id, req.body);
    return sendSuccess(res, "Transaksi berhasil diperbarui.", data);
  } catch (error) {
    return next(error);
  }
}

async function deleteTransaction(req, res, next) {
  try {
    const data = await transactionService.remove(req.user.id, req.params.id);
    return sendSuccess(res, "Transaksi berhasil dihapus.", data);
  } catch (error) {
    return next(error);
  }
}

async function uploadReceipt(req, res, next) {
  try {
    if (!req.file) {
      return next(new AppError("File gambar bukti transaksi wajib diunggah.", 400, "FILE_REQUIRED"));
    }
    const uploaded = await storageService.uploadReceiptFile(req.user.id, req.file);
    return sendCreated(res, "Bukti transaksi berhasil diunggah.", uploaded);
  } catch (error) {
    return next(error);
  }
}

async function getReceipt(req, res, next) {
  try {
    const { buffer, contentType } = await storageService.getReceiptFile(req.user.id, req.query.path);
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "private, max-age=300");
    return res.status(200).send(buffer);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  uploadReceipt,
  getReceipt,
};
