const { Op } = require("sequelize");
const { MonthlyBudget, Category } = require("../models");

const includeCategory = {
  model: Category,
  as: "category",
  attributes: ["id", "name", "type", "icon", "colorHex"],
};

async function findAllByUser(userId, { q, month, year } = {}, tx) {
  const where = { userId };
  if (month) where.periodMonth = Number(month);
  if (year) where.periodYear = Number(year);

  const categoryInclude = q
    ? { ...includeCategory, where: { name: { [Op.iLike]: `%${q}%` } } }
    : includeCategory;

  const rows = await MonthlyBudget.findAll({
    where,
    include: [categoryInclude],
    order: [
      ["periodYear", "DESC"],
      ["periodMonth", "DESC"],
      ["createdAt", "DESC"],
    ],
    transaction: tx,
  });
  return rows.map((r) => r.get({ plain: true }));
}

async function findById(id, tx) {
  const row = await MonthlyBudget.findByPk(id, {
    include: [includeCategory],
    transaction: tx,
  });
  return row ? row.get({ plain: true }) : null;
}

async function findUniquePeriod(userId, categoryId, periodMonth, periodYear, tx) {
  const row = await MonthlyBudget.findOne({
    where: { userId, categoryId, periodMonth, periodYear },
    transaction: tx,
  });
  return row ? row.get({ plain: true }) : null;
}

async function create(data, tx) {
  const created = await MonthlyBudget.create(data, { transaction: tx });
  return findById(created.id, tx);
}

async function updateById(id, data, tx) {
  await MonthlyBudget.update(data, { where: { id }, transaction: tx });
  return findById(id, tx);
}

async function deleteById(id, tx) {
  await MonthlyBudget.destroy({ where: { id }, transaction: tx });
}

module.exports = {
  findAllByUser,
  findById,
  findUniquePeriod,
  create,
  updateById,
  deleteById,
};
