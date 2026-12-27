const { Op, fn, col } = require("sequelize");
const { Transaction, Category, SavingTarget } = require("../models");

const includeRelations = [
  {
    model: Category,
    as: "category",
    attributes: ["id", "name", "type", "icon", "colorHex"],
  },
  {
    model: SavingTarget,
    as: "target",
    attributes: ["id", "title", "status"],
  },
];

async function findAllByUser(userId, { q, type, categoryId, targetId, from, to } = {}, tx) {
  const where = { userId };
  if (type) where.type = type;
  if (categoryId) where.categoryId = categoryId;
  if (targetId) where.targetId = targetId;
  if (q) where.note = { [Op.iLike]: `%${q}%` };

  if (from || to) {
    where.transactionDate = {};
    if (from) where.transactionDate[Op.gte] = from;
    if (to) where.transactionDate[Op.lte] = to;
  }

  const rows = await Transaction.findAll({
    where,
    include: includeRelations,
    order: [["transactionDate", "DESC"]],
    transaction: tx,
  });
  return rows.map((r) => r.get({ plain: true }));
}

async function findById(id, tx) {
  const row = await Transaction.findByPk(id, {
    include: includeRelations,
    transaction: tx,
  });
  return row ? row.get({ plain: true }) : null;
}

async function create(data, tx) {
  const created = await Transaction.create(data, { transaction: tx });
  return findById(created.id, tx);
}

async function updateById(id, data, tx) {
  await Transaction.update(data, { where: { id }, transaction: tx });
  return findById(id, tx);
}

async function deleteById(id, tx) {
  await Transaction.destroy({ where: { id }, transaction: tx });
}

async function sumExpenseByCategoryAndDateRange(userId, categoryId, startDate, endDate, tx) {
  const total = await Transaction.sum("amount", {
    where: {
      userId,
      type: "EXPENSE",
      categoryId,
      transactionDate: { [Op.gte]: startDate, [Op.lte]: endDate },
    },
    transaction: tx,
  });
  return Number(total || 0);
}

async function sumByTypeAndDateRange(userId, type, startDate, endDate, tx) {
  const total = await Transaction.sum("amount", {
    where: {
      userId,
      type,
      transactionDate: { [Op.gte]: startDate, [Op.lte]: endDate },
    },
    transaction: tx,
  });
  return Number(total || 0);
}

async function sumDepositsUpToDateByTarget(userId, endDate, tx) {
  const rows = await Transaction.findAll({
    attributes: ["targetId", [fn("SUM", col("amount")), "total"]],
    where: {
      userId,
      type: "DEPOSIT",
      targetId: { [Op.not]: null },
      transactionDate: { [Op.lte]: endDate },
    },
    group: ["targetId"],
    raw: true,
    transaction: tx,
  });

  const map = new Map();
  for (const row of rows) {
    map.set(row.targetId, Number(row.total || 0));
  }
  return map;
}

function countByDateRange(userId, startDate, endDate, tx) {
  return Transaction.count({
    where: {
      userId,
      transactionDate: { [Op.gte]: startDate, [Op.lte]: endDate },
    },
    transaction: tx,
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
