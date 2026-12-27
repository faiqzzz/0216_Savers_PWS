const { Op } = require("sequelize");
const { Category, SavingTarget, Transaction, MonthlyBudget } = require("../models");

async function findAllForUser(userId, { q, type } = {}, tx) {
  const where = {
    [Op.or]: [{ userId: { [Op.is]: null } }, { userId }],
  };

  if (type) where.type = type;
  if (q) where.name = { [Op.iLike]: `%${q}%` };

  const rows = await Category.findAll({
    where,
    order: [
      ["userId", "ASC NULLS FIRST"],
      ["name", "ASC"],
    ],
    transaction: tx,
  });
  return rows.map((r) => r.get({ plain: true }));
}

async function findById(id, tx) {
  const row = await Category.findByPk(id, { transaction: tx });
  return row ? row.get({ plain: true }) : null;
}

async function create(data, tx) {
  const row = await Category.create(data, { transaction: tx });
  return row.get({ plain: true });
}

async function updateById(id, data, tx) {
  await Category.update(data, { where: { id }, transaction: tx });
  return findById(id, tx);
}

async function deleteById(id, tx) {
  await Category.destroy({ where: { id }, transaction: tx });
}

async function countReferences(categoryId, tx) {
  const [targets, transactions, budgets] = await Promise.all([
    SavingTarget.count({ where: { categoryId }, transaction: tx }),
    Transaction.count({ where: { categoryId }, transaction: tx }),
    MonthlyBudget.count({ where: { categoryId }, transaction: tx }),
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
