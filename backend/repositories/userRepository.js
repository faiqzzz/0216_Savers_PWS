const { prisma } = require("../config/prisma");

function findByEmail(email, tx = prisma) {
  return tx.user.findUnique({ where: { email } });
}

function findById(id, tx = prisma) {
  return tx.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      preferences: true,
      createdAt: true,
    },
  });
}

function findRoleStatusById(id, tx = prisma) {
  return tx.user.findUnique({
    where: { id },
    select: { id: true, role: true, isActive: true },
  });
}

async function lockUserRowForUpdate(userId, tx = prisma) {
  const rows = await tx.$queryRaw`
    SELECT id, role, is_active AS "isActive"
    FROM users
    WHERE id = ${userId}::uuid
    FOR UPDATE
  `;
  return rows[0] || null;
}

function create(data, tx = prisma) {
  return tx.user.create({ data });
}

function updateById(id, data, tx = prisma) {
  return tx.user.update({
    where: { id },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      preferences: true,
      createdAt: true,
    },
  });
}

module.exports = {
  findByEmail,
  findById,
  findRoleStatusById,
  lockUserRowForUpdate,
  create,
  updateById,
};
