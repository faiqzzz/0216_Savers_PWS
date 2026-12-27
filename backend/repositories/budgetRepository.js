const { prisma } = require("../config/prisma");

const includeCategory = {
  category: { select: { id: true, name: true, type: true, icon: true, colorHex: true } },
};

function findAllByUser(userId, { q, month, year } = {}, tx = prisma) {
  const where = { userId };
  if (month) where.periodMonth = Number(month);
  if (year) where.periodYear = Number(year);
  if (q) where.category = { name: { contains: q, mode: "insensitive" } };

  return tx.monthlyBudget.findMany({
    where,
    include: includeCategory,
    orderBy: [{ periodYear: "desc" }, { periodMonth: "desc" }, { createdAt: "desc" }],
  });
}

function findById(id, tx = prisma) {
  return tx.monthlyBudget.findUnique({ where: { id }, include: includeCategory });
}

function findUniquePeriod(userId, categoryId, periodMonth, periodYear, tx = prisma) {
  return tx.monthlyBudget.findUnique({
    where: {
      userId_categoryId_periodMonth_periodYear: {
        userId,
        categoryId,
        periodMonth,
        periodYear,
      },
    },
  });
}

function create(data, tx = prisma) {
  return tx.monthlyBudget.create({ data, include: includeCategory });
}

function updateById(id, data, tx = prisma) {
  return tx.monthlyBudget.update({ where: { id }, data, include: includeCategory });
}

function deleteById(id, tx = prisma) {
  return tx.monthlyBudget.delete({ where: { id } });
}

module.exports = {
  findAllByUser,
  findById,
  findUniquePeriod,
  create,
  updateById,
  deleteById,
};
