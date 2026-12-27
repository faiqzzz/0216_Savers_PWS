const { prisma } = require("../config/prisma");

function create(data, tx = prisma) {
  return tx.refreshToken.create({ data });
}

function findByTokenHash(tokenHash, tx = prisma) {
  return tx.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
        },
      },
    },
  });
}

function revokeById(id, tx = prisma) {
  return tx.refreshToken.update({
    where: { id },
    data: { revokedAt: new Date() },
  });
}

function revokeAllActiveForUser(userId, tx = prisma) {
  return tx.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

module.exports = {
  create,
  findByTokenHash,
  revokeById,
  revokeAllActiveForUser,
};
