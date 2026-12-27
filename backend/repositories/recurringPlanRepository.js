const { prisma } = require("../config/prisma");

const includeTarget = {
  target: {
    select: { id: true, title: true, status: true, targetAmount: true, currentAmount: true },
  },
};

function findAllByUser(userId, { q, frequency, isActive } = {}, tx = prisma) {
  const where = { userId };
  if (frequency) where.frequency = frequency;
  if (typeof isActive === "boolean") where.isActive = isActive;
  if (q) where.title = { contains: q, mode: "insensitive" };

  return tx.recurringPlan.findMany({
    where,
    include: includeTarget,
    orderBy: [{ nextRunDate: "asc" }, { createdAt: "desc" }],
  });
}

function findById(id, tx = prisma) {
  return tx.recurringPlan.findUnique({ where: { id }, include: includeTarget });
}

function create(data, tx = prisma) {
  return tx.recurringPlan.create({ data, include: includeTarget });
}

function updateById(id, data, tx = prisma) {
  return tx.recurringPlan.update({ where: { id }, data, include: includeTarget });
}

function deleteById(id, tx = prisma) {
  return tx.recurringPlan.delete({ where: { id } });
}

module.exports = {
  findAllByUser,
  findById,
  create,
  updateById,
  deleteById,
};
