const AppError = require("../utils/AppError");
const categoryRepository = require("../repositories/categoryRepository");

function formatCategory(cat) {
  return {
    id: cat.id,
    user_id: cat.userId,
    is_builtin: cat.userId === null,
    name: cat.name,
    type: cat.type,
    icon: cat.icon,
    color_hex: cat.colorHex,
    metadata: cat.metadata,
    created_at: cat.createdAt,
  };
}

async function list(userId, query = {}) {
  const validTypes = ["INCOME", "EXPENSE", "SAVING"];
  if (query.type && !validTypes.includes(query.type)) {
    throw new AppError(
      "Parameter filter type tidak valid. Gunakan INCOME, EXPENSE, atau SAVING.",
      400,
      "INVALID_FILTER"
    );
  }

  const categories = await categoryRepository.findAllForUser(userId, {
    q: query.q ? String(query.q).trim() : undefined,
    type: query.type,
  });
  return categories.map(formatCategory);
}

async function getById(userId, categoryId) {
  const category = await categoryRepository.findById(categoryId);
  if (!category) {
    throw new AppError("Kategori tidak ditemukan.", 404, "CATEGORY_NOT_FOUND");
  }
  if (category.userId !== null && category.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin mengakses kategori ini.", 403, "FORBIDDEN");
  }
  return formatCategory(category);
}

async function create(userId, payload) {
  const created = await categoryRepository.create({
    userId,
    name: payload.name,
    type: payload.type,
    icon: payload.icon ?? null,
    colorHex: payload.color_hex ?? null,
    metadata: payload.metadata ?? {},
  });
  return formatCategory(created);
}

async function update(userId, categoryId, payload) {
  const existing = await categoryRepository.findById(categoryId);
  if (!existing) {
    throw new AppError("Kategori tidak ditemukan.", 404, "CATEGORY_NOT_FOUND");
  }
  if (existing.userId === null) {
    throw new AppError(
      "Kategori bawaan sistem bersifat baca-saja dan tidak dapat diubah.",
      403,
      "BUILTIN_CATEGORY_READONLY"
    );
  }
  if (existing.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin mengubah kategori milik pengguna lain.", 403, "FORBIDDEN");
  }

  if (payload.type && payload.type !== existing.type) {
    const refs = await categoryRepository.countReferences(categoryId);
    if (refs.total > 0) {
      throw new AppError(
        "Tipe kategori tidak dapat diubah karena sudah digunakan pada target, transaksi, atau anggaran.",
        409,
        "CATEGORY_TYPE_CONFLICT"
      );
    }
  }

  const updated = await categoryRepository.updateById(categoryId, {
    ...(payload.name !== undefined ? { name: payload.name } : {}),
    ...(payload.type !== undefined ? { type: payload.type } : {}),
    ...(payload.icon !== undefined ? { icon: payload.icon } : {}),
    ...(payload.color_hex !== undefined ? { colorHex: payload.color_hex } : {}),
    ...(payload.metadata !== undefined ? { metadata: payload.metadata } : {}),
  });

  return formatCategory(updated);
}

async function remove(userId, categoryId) {
  const existing = await categoryRepository.findById(categoryId);
  if (!existing) {
    throw new AppError("Kategori tidak ditemukan.", 404, "CATEGORY_NOT_FOUND");
  }
  if (existing.userId === null) {
    throw new AppError(
      "Kategori bawaan sistem bersifat baca-saja dan tidak dapat dihapus.",
      403,
      "BUILTIN_CATEGORY_READONLY"
    );
  }
  if (existing.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin menghapus kategori milik pengguna lain.", 403, "FORBIDDEN");
  }

  const refs = await categoryRepository.countReferences(categoryId);
  if (refs.total > 0) {
    throw new AppError(
      "Kategori tidak dapat dihapus karena masih direferensikan oleh target tabungan, transaksi, atau anggaran bulanan.",
      409,
      "CATEGORY_IN_USE"
    );
  }

  await categoryRepository.deleteById(categoryId);
  return { id: categoryId, deleted: true };
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
