const { sequelize } = require("../config/db");
const AppError = require("../utils/AppError");
const { getJakartaTodayString } = require("../utils/date");
const userRepository = require("../repositories/userRepository");
const categoryRepository = require("../repositories/categoryRepository");
const targetRepository = require("../repositories/targetRepository");

const STANDARD_ACTIVE_TARGET_LIMIT = 3;

function formatTarget(target) {
  const targetAmount = Number(target.targetAmount);
  const currentAmount = Number(target.currentAmount);
  const remainingAmount = Math.max(0, Number((targetAmount - currentAmount).toFixed(2)));
  const progressPercent =
    targetAmount > 0 ? Math.min(100, Number(((currentAmount / targetAmount) * 100).toFixed(2))) : 0;

  return {
    id: target.id,
    user_id: target.userId,
    category_id: target.categoryId,
    category: target.category
      ? {
          id: target.category.id,
          name: target.category.name,
          type: target.category.type,
          icon: target.category.icon,
          color_hex: target.category.colorHex,
        }
      : undefined,
    title: target.title,
    target_amount: targetAmount,
    current_amount: currentAmount,
    remaining_amount: remainingAmount,
    progress_percent: progressPercent,
    deadline:
      target.deadline instanceof Date
        ? target.deadline.toISOString().slice(0, 10)
        : String(target.deadline).slice(0, 10),
    status: target.status,
    custom_fields: target.customFields,
    created_at: target.createdAt,
  };
}

function evaluateTargetStatus(currentStatus, currentAmount, targetAmount) {
  if (currentAmount >= targetAmount) return "COMPLETED";
  if (currentStatus === "COMPLETED" && currentAmount < targetAmount) return "PAUSED";
  return currentStatus;
}

async function list(userId, query = {}) {
  const validStatuses = ["ACTIVE", "COMPLETED", "PAUSED"];
  if (query.status && !validStatuses.includes(query.status)) {
    throw new AppError(
      "Parameter status tidak valid. Gunakan ACTIVE, COMPLETED, atau PAUSED.",
      400,
      "INVALID_FILTER"
    );
  }

  const targets = await targetRepository.findAllByUser(userId, {
    q: query.q ? String(query.q).trim() : undefined,
    status: query.status,
    categoryId: query.category_id,
  });
  return targets.map(formatTarget);
}

async function getById(userId, targetId) {
  const target = await targetRepository.findById(targetId);
  if (!target) {
    throw new AppError("Target tabungan tidak ditemukan.", 404, "TARGET_NOT_FOUND");
  }
  if (target.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin mengakses target tabungan ini.", 403, "FORBIDDEN");
  }
  return formatTarget(target);
}

async function create(userId, payload) {
  const todayJakarta = getJakartaTodayString();
  if (payload.deadline < todayJakarta) {
    throw new AppError(
      `Tanggal tenggat (deadline) tidak boleh kurang dari hari ini (${todayJakarta} WIB).`,
      422,
      "INVALID_DEADLINE"
    );
  }

  const created = await sequelize.transaction(async (tx) => {
    const lockedUser = await userRepository.lockUserRowForUpdate(userId, tx);
    if (!lockedUser || !lockedUser.isActive) {
      throw new AppError("Akun pengguna tidak valid atau nonaktif.", 401, "ACCOUNT_INACTIVE");
    }

    const category = await categoryRepository.findById(payload.category_id, tx);
    if (!category) {
      throw new AppError("Kategori tidak ditemukan.", 404, "CATEGORY_NOT_FOUND");
    }
    if (category.userId !== null && category.userId !== userId) {
      throw new AppError("Anda tidak memiliki akses ke kategori tersebut.", 403, "FORBIDDEN");
    }
    if (category.type !== "SAVING") {
      throw new AppError(
        "Target tabungan hanya boleh menggunakan kategori bertipe SAVING.",
        422,
        "CATEGORY_TYPE_MISMATCH"
      );
    }

    if (lockedUser.role === "STANDARD") {
      const activeCount = await targetRepository.countActiveByUser(userId, tx);
      if (activeCount >= STANDARD_ACTIVE_TARGET_LIMIT) {
        throw new AppError(
          "Pengguna STANDARD dibatasi maksimal 3 target tabungan berstatus ACTIVE. Jeda salah satu target atau upgrade ke PRO.",
          403,
          "STANDARD_TARGET_LIMIT_REACHED"
        );
      }
    }

    return targetRepository.create(
      {
        userId,
        categoryId: payload.category_id,
        title: payload.title,
        targetAmount: payload.target_amount,
        currentAmount: 0,
        deadline: new Date(`${payload.deadline}T00:00:00.000Z`),
        status: "ACTIVE",
        customFields: payload.custom_fields ?? {},
      },
      tx
    );
  });

  return formatTarget(created);
}

async function update(userId, targetId, payload) {
  const todayJakarta = getJakartaTodayString();

  const updated = await sequelize.transaction(async (tx) => {
    const lockedUser = await userRepository.lockUserRowForUpdate(userId, tx);
    if (!lockedUser || !lockedUser.isActive) {
      throw new AppError("Akun pengguna tidak valid atau nonaktif.", 401, "ACCOUNT_INACTIVE");
    }

    const existing = await targetRepository.findById(targetId, tx);
    if (!existing) {
      throw new AppError("Target tabungan tidak ditemukan.", 404, "TARGET_NOT_FOUND");
    }
    if (existing.userId !== userId) {
      throw new AppError("Anda tidak memiliki izin mengubah target tabungan ini.", 403, "FORBIDDEN");
    }

    if (payload.category_id) {
      const category = await categoryRepository.findById(payload.category_id, tx);
      if (!category) {
        throw new AppError("Kategori tidak ditemukan.", 404, "CATEGORY_NOT_FOUND");
      }
      if (category.userId !== null && category.userId !== userId) {
        throw new AppError("Anda tidak memiliki akses ke kategori tersebut.", 403, "FORBIDDEN");
      }
      if (category.type !== "SAVING") {
        throw new AppError(
          "Target tabungan hanya boleh menggunakan kategori bertipe SAVING.",
          422,
          "CATEGORY_TYPE_MISMATCH"
        );
      }
    }

    const existingDeadlineStr =
      existing.deadline instanceof Date
        ? existing.deadline.toISOString().slice(0, 10)
        : String(existing.deadline).slice(0, 10);

    if (payload.deadline && payload.deadline !== existingDeadlineStr && payload.deadline < todayJakarta) {
      throw new AppError(
        `Tanggal tenggat baru tidak boleh kurang dari hari ini (${todayJakarta} WIB).`,
        422,
        "INVALID_DEADLINE"
      );
    }

    const nextTargetAmount =
      payload.target_amount !== undefined ? Number(payload.target_amount) : Number(existing.targetAmount);
    const currentAmount = Number(existing.currentAmount);

    let nextStatus = payload.status || existing.status;
    if (existing.status === "PAUSED" && nextStatus === "ACTIVE" && lockedUser.role === "STANDARD") {
      const activeCount = await targetRepository.countActiveByUser(userId, tx);
      if (activeCount >= STANDARD_ACTIVE_TARGET_LIMIT) {
        throw new AppError(
          "Re-aktivasi ditolak: pengguna STANDARD maksimal memiliki 3 target berstatus ACTIVE.",
          403,
          "STANDARD_TARGET_LIMIT_REACHED"
        );
      }
    }

    nextStatus = evaluateTargetStatus(nextStatus, currentAmount, nextTargetAmount);

    return targetRepository.updateById(
      targetId,
      {
        ...(payload.category_id !== undefined ? { categoryId: payload.category_id } : {}),
        ...(payload.title !== undefined ? { title: payload.title } : {}),
        ...(payload.target_amount !== undefined ? { targetAmount: payload.target_amount } : {}),
        ...(payload.deadline !== undefined
          ? { deadline: new Date(`${payload.deadline}T00:00:00.000Z`) }
          : {}),
        ...(payload.custom_fields !== undefined ? { customFields: payload.custom_fields } : {}),
        status: nextStatus,
      },
      tx
    );
  });

  return formatTarget(updated);
}

async function remove(userId, targetId) {
  const existing = await targetRepository.findById(targetId);
  if (!existing) {
    throw new AppError("Target tabungan tidak ditemukan.", 404, "TARGET_NOT_FOUND");
  }
  if (existing.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin menghapus target tabungan ini.", 403, "FORBIDDEN");
  }

  const depositCount = await targetRepository.countDepositTransactions(targetId);
  if (depositCount > 0) {
    throw new AppError(
      "Target tabungan tidak dapat dihapus karena masih memiliki riwayat transaksi DEPOSIT. Ubah status target menjadi PAUSED sebagai gantinya.",
      409,
      "TARGET_HAS_DEPOSITS"
    );
  }

  await targetRepository.deleteById(targetId);
  return { id: targetId, deleted: true };
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  formatTarget,
  evaluateTargetStatus,
};
