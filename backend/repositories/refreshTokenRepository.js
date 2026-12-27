const { Op } = require("sequelize");
const { RefreshToken, User } = require("../models");

async function create(data, tx) {
  const row = await RefreshToken.create(data, { transaction: tx });
  return row.get({ plain: true });
}

async function findByTokenHash(tokenHash, tx) {
  const row = await RefreshToken.findOne({
    where: { tokenHash },
    include: [
      {
        model: User,
        as: "user",
        attributes: ["id", "name", "email", "role", "isActive"],
      },
    ],
    transaction: tx,
  });
  return row ? row.get({ plain: true }) : null;
}

async function revokeById(id, tx) {
  await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { id }, transaction: tx }
  );
}

async function revokeAllActiveForUser(userId, tx) {
  const [count] = await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { userId, revokedAt: { [Op.is]: null } }, transaction: tx }
  );
  return { count };
}

module.exports = {
  create,
  findByTokenHash,
  revokeById,
  revokeAllActiveForUser,
};
