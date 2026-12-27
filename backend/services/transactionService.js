const { sequelize } = require("../config/db");
const AppError = require("../utils/AppError");
const { getJakartaDayBounds } = require("../utils/date");
const { evaluateTargetStatus } = require("./targetService");
const categoryRepository = require("../repositories/categoryRepository");
const targetRepository = require("../repositories/targetRepository");
const transactionRepository = require("../repositories/transactionRepository");

const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const TYPE_TO_CATEGORY_MAP = {
  DEPOSIT: "SAVING",
  INCOME: "INCOME",
  EXPENSE: "EXPENSE",
};

function formatTransaction(trx) {
  return {
    id: trx.id,
    user_id: trx.userId,
    target_id: trx.targetId,
    category_id: trx.categoryId,
    type: trx.type,
    amount: Number(trx.amount),
    note: trx.note,
    transaction_date: trx.transactionDate,
    extra_attributes: trx.extraAttributes,
    created_at: trx.createdAt,
    category: trx.category
      ? {
          id: trx.category.id,
          name: trx.category.name,
          type: trx.category.type,
          icon: trx.category.icon,
          color_hex: trx.category.colorHex,
        }
      : undefined,
    target: trx.target
      ? {
          id: trx.target.id,
          title: trx.target.title,
          status: trx.target.status,
        }
      : null,
  };
}

function validateTransactionDateNotFuture(dateInput) {
  const txDate = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(txDate.getTime())) {
    throw new AppError("Format transaction_date tidak valid.", 422, "INVALID_DATE");
  }
  if (txDate > new Date(Date.now() + FUTURE_TOLERANCE_MS)) {
    throw new AppError(
      "Tanggal transaksi tidak boleh berada di masa depan.",
      422,
      "FUTURE_TRANSACTION_DATE"
    );
  }
  return txDate;
}

async function validateCategoryAlignment(userId, categoryId, txType, tx) {
  const category = await categoryRepository.findById(categoryId, tx);
  if (!category) {
    throw new AppError("Kategori tidak ditemukan.", 404, "CATEGORY_NOT_FOUND");
  }
  if (category.userId !== null && category.userId !== userId) {
    throw new AppError("Anda tidak memiliki akses ke kategori tersebut.", 403, "FORBIDDEN");
  }
  const expectedType = TYPE_TO_CATEGORY_MAP[txType];
  if (category.type !== expectedType) {
    throw new AppError(
      `Tipe kategori (${category.type}) tidak selaras dengan tipe transaksi (${txType}). Gunakan kategori bertipe ${expectedType}.`,
      422,
      "CATEGORY_TYPE_MISMATCH"
    );
  }
  return category;
}

async function list(userId, query = {}) {
  const validTypes = ["DEPOSIT", "INCOME", "EXPENSE"];
  if (query.type && !validTypes.includes(query.type)) {
    throw new AppError(
      "Parameter filter type tidak valid. Gunakan DEPOSIT, INCOME, atau EXPENSE.",
      400,
      "INVALID_FILTER"
    );
  }

  const fromDate = query.from ? getJakartaDayBounds(query.from).start : undefined;
  const toDate = query.to ? getJakartaDayBounds(query.to).end : undefined;
  if (fromDate && toDate && fromDate > toDate) {
    throw new AppError("Rentang tanggal tidak valid: from harus <= to.", 400, "INVALID_DATE_RANGE");
  }

  const items = await transactionRepository.findAllByUser(userId, {
    q: query.q ? String(query.q).trim() : undefined,
    type: query.type,
    categoryId: query.category_id,
    targetId: query.target_id,
    from: fromDate,
    to: toDate,
  });

  return items.map(formatTransaction);
}

async function getById(userId, transactionId) {
  const trx = await transactionRepository.findById(transactionId);
  if (!trx) {
    throw new AppError("Transaksi tidak ditemukan.", 404, "TRANSACTION_NOT_FOUND");
  }
  if (trx.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin mengakses transaksi ini.", 403, "FORBIDDEN");
  }
  return formatTransaction(trx);
}

async function create(userId, payload) {
  const txDate = validateTransactionDateNotFuture(payload.transaction_date);

  if (payload.type === "DEPOSIT" && !payload.target_id) {
    throw new AppError("Transaksi DEPOSIT wajib menyertakan target_id.", 422, "TARGET_REQUIRED");
  }
  if (payload.type !== "DEPOSIT" && payload.target_id) {
    throw new AppError(
      "Transaksi INCOME dan EXPENSE tidak boleh memiliki target_id (harus null).",
      422,
      "TARGET_MUST_BE_NULL"
    );
  }

  const created = await sequelize.transaction(async (tx) => {
    await validateCategoryAlignment(userId, payload.category_id, payload.type, tx);

    if (payload.type === "DEPOSIT") {
      const locked = await targetRepository.lockTargetRowsForUpdate([payload.target_id], tx);
      const target = locked[0];
      if (!target) {
        throw new AppError("Target tabungan tujuan tidak ditemukan.", 404, "TARGET_NOT_FOUND");
      }
      if (target.userId !== userId) {
        throw new AppError("Anda tidak memiliki akses ke target tabungan tujuan.", 403, "FORBIDDEN");
      }
      if (target.status !== "ACTIVE") {
        throw new AppError(
          `Setoran DEPOSIT hanya dapat masuk ke target berstatus ACTIVE (status saat ini: ${target.status}).`,
          409,
          "TARGET_NOT_ACTIVE"
        );
      }

      const newBalance = Number((Number(target.currentAmount) + Number(payload.amount)).toFixed(2));
      const nextStatus = evaluateTargetStatus(target.status, newBalance, Number(target.targetAmount));

      await targetRepository.updateById(
        target.id,
        { currentAmount: newBalance, status: nextStatus },
        tx
      );
    }

    return transactionRepository.create(
      {
        userId,
        type: payload.type,
        categoryId: payload.category_id,
        targetId: payload.type === "DEPOSIT" ? payload.target_id : null,
        amount: payload.amount,
        note: payload.note ?? null,
        transactionDate: txDate,
        extraAttributes: payload.extra_attributes ?? {},
      },
      tx
    );
  });

  return formatTransaction(created);
}

async function update(userId, transactionId, payload) {
  const updated = await sequelize.transaction(async (tx) => {
    const existing = await transactionRepository.findById(transactionId, tx);
    if (!existing) {
      throw new AppError("Transaksi tidak ditemukan.", 404, "TRANSACTION_NOT_FOUND");
    }
    if (existing.userId !== userId) {
      throw new AppError("Anda tidak memiliki izin mengubah transaksi ini.", 403, "FORBIDDEN");
    }

    const newType = payload.type ?? existing.type;
    const newCategoryId = payload.category_id ?? existing.categoryId;
    const newAmount = payload.amount !== undefined ? Number(payload.amount) : Number(existing.amount);
    const oldAmount = Number(existing.amount);
    const newTargetId =
      newType === "DEPOSIT"
        ? payload.target_id !== undefined
          ? payload.target_id
          : existing.targetId
        : null;

    if (newType === "DEPOSIT" && !newTargetId) {
      throw new AppError("Transaksi DEPOSIT wajib menyertakan target_id.", 422, "TARGET_REQUIRED");
    }
    if (newType !== "DEPOSIT" && payload.target_id) {
      throw new AppError(
        "Transaksi INCOME dan EXPENSE wajib memiliki target_id = null.",
        422,
        "TARGET_MUST_BE_NULL"
      );
    }

    const newTxDate =
      payload.transaction_date !== undefined
        ? validateTransactionDateNotFuture(payload.transaction_date)
        : existing.transactionDate;

    await validateCategoryAlignment(userId, newCategoryId, newType, tx);

    const affectedTargetIds = [];
    if (existing.type === "DEPOSIT" && existing.targetId) affectedTargetIds.push(existing.targetId);
    if (newType === "DEPOSIT" && newTargetId) affectedTargetIds.push(newTargetId);

    const lockedRows = await targetRepository.lockTargetRowsForUpdate(affectedTargetIds, tx);
    const targetMap = new Map(lockedRows.map((row) => [row.id, row]));

    function getOwnedTarget(id) {
      const target = targetMap.get(id);
      if (!target) throw new AppError("Target tabungan tidak ditemukan.", 404, "TARGET_NOT_FOUND");
      if (target.userId !== userId) {
        throw new AppError("Anda tidak memiliki akses ke target tabungan tersebut.", 403, "FORBIDDEN");
      }
      return target;
    }

    // Rekonsiliasi saldo atomik untuk 5 kondisi transisi transaksi (SRS FR-TRX-3)
    if (existing.type === "DEPOSIT" && newType === "DEPOSIT" && existing.targetId === newTargetId) {
      const targetA = getOwnedTarget(existing.targetId);
      const delta = Number((newAmount - oldAmount).toFixed(2));
      if (delta > 0 && targetA.status !== "ACTIVE") {
        throw new AppError("Penambahan nominal setoran hanya diizinkan pada target ACTIVE.", 409, "TARGET_NOT_ACTIVE");
      }
      const nextBalance = Number((Number(targetA.currentAmount) + delta).toFixed(2));
      if (nextBalance < 0) throw new AppError("Saldo target tidak mencukupi.", 409, "NEGATIVE_BALANCE");
      const nextStatus = evaluateTargetStatus(targetA.status, nextBalance, Number(targetA.targetAmount));
      await targetRepository.updateById(targetA.id, { currentAmount: nextBalance, status: nextStatus }, tx);
    } else if (existing.type === "DEPOSIT" && newType === "DEPOSIT" && existing.targetId !== newTargetId) {
      const targetA = getOwnedTarget(existing.targetId);
      const targetB = getOwnedTarget(newTargetId);
      if (targetB.status !== "ACTIVE") {
        throw new AppError("Target tujuan pemindahan setoran harus berstatus ACTIVE.", 409, "TARGET_NOT_ACTIVE");
      }

      const nextBalanceA = Number((Number(targetA.currentAmount) - oldAmount).toFixed(2));
      if (nextBalanceA < 0) throw new AppError("Saldo target asal tidak mencukupi.", 409, "NEGATIVE_BALANCE");
      const nextStatusA = evaluateTargetStatus(targetA.status, nextBalanceA, Number(targetA.targetAmount));

      const nextBalanceB = Number((Number(targetB.currentAmount) + newAmount).toFixed(2));
      const nextStatusB = evaluateTargetStatus(targetB.status, nextBalanceB, Number(targetB.targetAmount));

      await targetRepository.updateById(targetA.id, { currentAmount: nextBalanceA, status: nextStatusA }, tx);
      await targetRepository.updateById(targetB.id, { currentAmount: nextBalanceB, status: nextStatusB }, tx);
    } else if (existing.type !== "DEPOSIT" && newType === "DEPOSIT") {
      const targetB = getOwnedTarget(newTargetId);
      if (targetB.status !== "ACTIVE") {
        throw new AppError("Target tujuan setoran harus berstatus ACTIVE.", 409, "TARGET_NOT_ACTIVE");
      }
      const nextBalanceB = Number((Number(targetB.currentAmount) + newAmount).toFixed(2));
      const nextStatusB = evaluateTargetStatus(targetB.status, nextBalanceB, Number(targetB.targetAmount));
      await targetRepository.updateById(targetB.id, { currentAmount: nextBalanceB, status: nextStatusB }, tx);
    } else if (existing.type === "DEPOSIT" && newType !== "DEPOSIT") {
      const targetA = getOwnedTarget(existing.targetId);
      const nextBalanceA = Number((Number(targetA.currentAmount) - oldAmount).toFixed(2));
      if (nextBalanceA < 0) throw new AppError("Saldo target asal tidak mencukupi.", 409, "NEGATIVE_BALANCE");
      const nextStatusA = evaluateTargetStatus(targetA.status, nextBalanceA, Number(targetA.targetAmount));
      await targetRepository.updateById(targetA.id, { currentAmount: nextBalanceA, status: nextStatusA }, tx);
    }

    return transactionRepository.updateById(
      transactionId,
      {
        type: newType,
        categoryId: newCategoryId,
        targetId: newTargetId,
        amount: newAmount,
        note: payload.note !== undefined ? payload.note : existing.note,
        transactionDate: newTxDate,
        extraAttributes:
          payload.extra_attributes !== undefined ? payload.extra_attributes : existing.extraAttributes,
      },
      tx
    );
  });

  return formatTransaction(updated);
}

async function remove(userId, transactionId) {
  await sequelize.transaction(async (tx) => {
    const existing = await transactionRepository.findById(transactionId, tx);
    if (!existing) {
      throw new AppError("Transaksi tidak ditemukan.", 404, "TRANSACTION_NOT_FOUND");
    }
    if (existing.userId !== userId) {
      throw new AppError("Anda tidak memiliki izin menghapus transaksi ini.", 403, "FORBIDDEN");
    }

    if (existing.type === "DEPOSIT" && existing.targetId) {
      const locked = await targetRepository.lockTargetRowsForUpdate([existing.targetId], tx);
      const target = locked[0];
      if (target) {
        const nextBalance = Math.max(
          0,
          Number((Number(target.currentAmount) - Number(existing.amount)).toFixed(2))
        );
        const nextStatus = evaluateTargetStatus(target.status, nextBalance, Number(target.targetAmount));
        await targetRepository.updateById(target.id, { currentAmount: nextBalance, status: nextStatus }, tx);
      }
    }

    await transactionRepository.deleteById(transactionId, tx);
  });

  return { id: transactionId, deleted: true };
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  formatTransaction,
};
