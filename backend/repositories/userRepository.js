const { QueryTypes } = require("sequelize");
const { sequelize, User } = require("../models");

const publicAttributes = ["id", "name", "email", "role", "isActive", "preferences", "createdAt"];

async function findByEmail(email, tx) {
  const row = await User.findOne({ where: { email }, transaction: tx });
  return row ? row.get({ plain: true }) : null;
}

async function findById(id, tx) {
  const row = await User.findByPk(id, { attributes: publicAttributes, transaction: tx });
  return row ? row.get({ plain: true }) : null;
}

async function findRoleStatusById(id, tx) {
  const row = await User.findByPk(id, {
    attributes: ["id", "role", "isActive"],
    transaction: tx,
  });
  return row ? row.get({ plain: true }) : null;
}

async function lockUserRowForUpdate(userId, tx) {
  const rows = await sequelize.query(
    'SELECT id, role, is_active AS "isActive" FROM users WHERE id = :userId::uuid FOR UPDATE',
    {
      replacements: { userId },
      type: QueryTypes.SELECT,
      transaction: tx,
    }
  );
  return rows[0] || null;
}

async function create(data, tx) {
  const row = await User.create(data, { transaction: tx });
  return row.get({ plain: true });
}

async function updateById(id, data, tx) {
  await User.update(data, { where: { id }, transaction: tx });
  return findById(id, tx);
}

module.exports = {
  findByEmail,
  findById,
  findRoleStatusById,
  lockUserRowForUpdate,
  create,
  updateById,
};
