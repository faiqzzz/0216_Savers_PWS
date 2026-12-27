const { Op, QueryTypes } = require("sequelize");
const { sequelize, SavingTarget, Category, Transaction } = require("../models");

const categoryInclude = {
  model: Category,
  as: "category",
  attributes: ["id", "name", "type", "icon", "colorHex"],
};

async function findAllByUser(userId, { q, status, categoryId } = {}, tx) {
  const where = { userId };
  if (status) where.status = status;
  if (categoryId) where.categoryId = categoryId;
  if (q) where.title = { [Op.iLike]: `%${q}%` };

  const rows = await SavingTarget.findAll({
    where,
    include: [categoryInclude],
    order: [["createdAt", "DESC"]],
    transaction: tx,
  });
  return rows.map((r) => r.get({ plain: true }));
}

async function findById(id, tx) {
  const row = await SavingTarget.findByPk(id, {
    include: [categoryInclude],
    transaction: tx,
  });
  return row ? row.get({ plain: true }) : null;
}

function countActiveByUser(userId, tx) {
  return SavingTarget.count({
    where: { userId, status: "ACTIVE" },
    transaction: tx,
  });
}

async function lockTargetRowsForUpdate(targetIds, tx) {
  if (!targetIds.length) return [];
  const sortedUnique = [...new Set(targetIds)].sort();
  return sequelize.query(
    `SELECT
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
    WHERE id IN (:ids)
    ORDER BY id ASC
    FOR UPDATE`,
    {
      replacements: { ids: sortedUnique },
      type: QueryTypes.SELECT,
      transaction: tx,
    }
  );
}

async function create(data, tx) {
  const created = await SavingTarget.create(data, { transaction: tx });
  return findById(created.id, tx);
}

async function updateById(id, data, tx) {
  await SavingTarget.update(data, { where: { id }, transaction: tx });
  return findById(id, tx);
}

async function deleteById(id, tx) {
  await SavingTarget.destroy({ where: { id }, transaction: tx });
}

function countDepositTransactions(targetId, tx) {
  return Transaction.count({
    where: { targetId, type: "DEPOSIT" },
    transaction: tx,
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
