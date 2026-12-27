const { prisma } = require("../config/prisma");

const categorySelect = {
  id: true,
  name: true,
  type: true,
  icon: true,
  colorHex: true,
};

function findAllByUser(userId, { q, status, categoryId } = {}, tx = prisma) {
  const where = { userId };
  if (status) where.status = status;
  if (categoryId) where.categoryId = categoryId;
  if (q) where.title = { contains: q, mode: "insensitive" };

  return tx.savingTarget.findMany({
    where,
    include: { category: { select: categorySelect } },
    orderBy: { createdAt: "desc" },
  });
}

function findById(id, tx = prisma) {
  return tx.savingTarget.findUnique({
    where: { id },
    include: { category: { select: categorySelect } },
  });
}

function countActiveByUser(userId, tx = prisma) {
  return tx.savingTarget.count({
    where: { userId, status: "ACTIVE" },
  });
}

async function lockTargetRowsForUpdate(targetIds, tx = prisma) {
  if (!targetIds.length) return [];
  const sortedUnique = [...new Set(targetIds)].sort();
  return tx.$queryRaw`
    SELECT
      id,
      user_id AS "userId",
      category_id AS "categoryId",
      title,
      target_amount AS "targetAmount",
      current_amount AS "currentAmount",
      deadline,
      status,
      custom_fields AS "customFields",
      created_at AS "createdAt"
    FROM saving_targets
    WHERE id = ANY(${sortedUnique}::uuid[])
    ORDER BY id ASC
    FOR UPDATE
  `;
}

function create(data, tx = prisma) {
  return tx.savingTarget.create({
    data,
    include: { category: { select: categorySelect } },
  });
}

function updateById(id, data, tx = prisma) {
  return tx.savingTarget.update({
    where: { id },
    data,
    include: { category: { select: categorySelect } },
  });
}

function deleteById(id, tx = prisma) {
  return tx.savingTarget.delete({ where: { id } });
}

function countDepositTransactions(targetId, tx = prisma) {
  return tx.transaction.count({
    where: { targetId, type: "DEPOSIT" },
  });
}

module.exports = {
  findAllByUser,
  findById,
  countActiveByUser,
  lockTargetRowsForUpdate,
  create,
  updateById,
  deleteById,
  countDepositTransactions,
};
