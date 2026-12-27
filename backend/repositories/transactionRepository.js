const { prisma } = require("../config/prisma");

const includeRelations = {
  category: { select: { id: true, name: true, type: true, icon: true, colorHex: true } },
  target: { select: { id: true, title: true, status: true } },
};

function findAllByUser(userId, { q, type, categoryId, targetId, from, to } = {}, tx = prisma) {
  const where = { userId };
  if (type) where.type = type;
  if (categoryId) where.categoryId = categoryId;
  if (targetId) where.targetId = targetId;
  if (q) where.note = { contains: q, mode: "insensitive" };

  if (from || to) {
    where.transactionDate = {};
    if (from) where.transactionDate.gte = from;
    if (to) where.transactionDate.lte = to;
  }

  return tx.transaction.findMany({
    where,
    include: includeRelations,
    orderBy: { transactionDate: "desc" },
  });
}

function findById(id, tx = prisma) {
  return tx.transaction.findUnique({
    where: { id },
    include: includeRelations,
  });
}

function create(data, tx = prisma) {
  return tx.transaction.create({ data, include: includeRelations });
}

function updateById(id, data, tx = prisma) {
  return tx.transaction.update({ where: { id }, data, include: includeRelations });
}

function deleteById(id, tx = prisma) {
  return tx.transaction.delete({ where: { id } });
}

async function sumExpenseByCategoryAndDateRange(userId, categoryId, startDate, endDate, tx = prisma) {
  const agg = await tx.transaction.aggregate({
    where: {
      userId,
      type: "EXPENSE",
      categoryId,
      transactionDate: { gte: startDate, lte: endDate },
    },
    _sum: { amount: true },
  });
  return Number(agg._sum.amount || 0);
}

async function sumByTypeAndDateRange(userId, type, startDate, endDate, tx = prisma) {
  const agg = await tx.transaction.aggregate({
    where: {
      userId,
      type,
      transactionDate: { gte: startDate, lte: endDate },
    },
    _sum: { amount: true },
  });
  return Number(agg._sum.amount || 0);
}

async function sumDepositsUpToDateByTarget(userId, endDate, tx = prisma) {
  const grouped = await tx.transaction.groupBy({
    by: ["targetId"],
    where: {
      userId,
      type: "DEPOSIT",
      targetId: { not: null },
      transactionDate: { lte: endDate },
    },
    _sum: { amount: true },
  });

  const map = new Map();
  for (const row of grouped) {
    map.set(row.targetId, Number(row._sum.amount || 0));
  }
  return map;
}

function countByDateRange(userId, startDate, endDate, tx = prisma) {
  return tx.transaction.count({
    where: {
      userId,
      transactionDate: { gte: startDate, lte: endDate },
    },
  });
}

module.exports = {
  findAllByUser,
  findById,
  create,
  updateById,
  deleteById,
  sumExpenseByCategoryAndDateRange,
  sumByTypeAndDateRange,
  sumDepositsUpToDateByTarget,
  countByDateRange,
};
