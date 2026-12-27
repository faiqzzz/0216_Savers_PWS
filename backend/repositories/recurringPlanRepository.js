const { Op } = require("sequelize");
const { RecurringPlan, SavingTarget } = require("../models");

const includeTarget = {
  model: SavingTarget,
  as: "target",
  attributes: ["id", "title", "status", "targetAmount", "currentAmount"],
};

async function findAllByUser(userId, { q, frequency, isActive } = {}, tx) {
  const where = { userId };
  if (frequency) where.frequency = frequency;
  if (typeof isActive === "boolean") where.isActive = isActive;
  if (q) where.title = { [Op.iLike]: `%${q}%` };

  const rows = await RecurringPlan.findAll({
    where,
    include: [includeTarget],
    order: [
      ["nextRunDate", "ASC"],
      ["createdAt", "DESC"],
    ],
    transaction: tx,
  });
  return rows.map((r) => r.get({ plain: true }));
}

async function findById(id, tx) {
  const row = await RecurringPlan.findByPk(id, {
    include: [includeTarget],
    transaction: tx,
  });
  return row ? row.get({ plain: true }) : null;
}

async function create(data, tx) {
  const created = await RecurringPlan.create(data, { transaction: tx });
  return findById(created.id, tx);
}

async function updateById(id, data, tx) {
  await RecurringPlan.update(data, { where: { id }, transaction: tx });
  return findById(id, tx);
}

async function deleteById(id, tx) {
  await RecurringPlan.destroy({ where: { id }, transaction: tx });
}

module.exports = {
  findAllByUser,
  findById,
  create,
  updateById,
  deleteById,
};
