const { prisma } = require("../config/prisma");

function findAllForUser(userId, { q, type } = {}, tx = prisma) {
  const where = {
    OR: [{ userId: null }, { userId }],
  };

  if (type) where.type = type;
  if (q) where.name = { contains: q, mode: "insensitive" };

  return tx.category.findMany({
    where,
    orderBy: [{ userId: "asc" }, { name: "asc" }],
  });
}

function findById(id, tx = prisma) {
  return tx.category.findUnique({ where: { id } });
}

function create(data, tx = prisma) {
  return tx.category.create({ data });
}

function updateById(id, data, tx = prisma) {
  return tx.category.update({ where: { id }, data });
}

function deleteById(id, tx = prisma) {
  return tx.category.delete({ where: { id } });
}

async function countReferences(categoryId, tx = prisma) {
  const [targets, transactions, budgets] = await Promise.all([
    tx.savingTarget.count({ where: { categoryId } }),
    tx.transaction.count({ where: { categoryId } }),
    tx.monthlyBudget.count({ where: { categoryId } }),
  ]);
  return { targets, transactions, budgets, total: targets + transactions + budgets };
}

module.exports = {
  findAllForUser,
  findById,
  create,
  updateById,
  deleteById,
  countReferences,
};
