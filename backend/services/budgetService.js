const AppError = require("../utils/AppError");
const { getJakartaMonthBounds } = require("../utils/date");
const categoryRepository = require("../repositories/categoryRepository");
const budgetRepository = require("../repositories/budgetRepository");
const transactionRepository = require("../repositories/transactionRepository");

function computeBudgetMetrics(budget, spentAmount) {
  const limitAmount = Number(budget.limitAmount);
  const remainingAmount = Number((limitAmount - spentAmount).toFixed(2));
  const usagePercent =
    limitAmount > 0 ? Number(((spentAmount / limitAmount) * 100).toFixed(2)) : 0;

  const rules = budget.alertRules || { warning_percent: 80, critical_percent: 100 };
  const warningPercent = Number(rules.warning_percent ?? 80);
  const criticalPercent = Number(rules.critical_percent ?? 100);

  let alertStatus = "NORMAL";
  if (usagePercent >= criticalPercent) {
    alertStatus = "CRITICAL";
  } else if (usagePercent >= warningPercent) {
    alertStatus = "WARNING";
  }

  return {
    id: budget.id,
    user_id: budget.userId,
    category_id: budget.categoryId,
    category: budget.category
      ? {
          id: budget.category.id,
          name: budget.category.name,
          type: budget.category.type,
          icon: budget.category.icon,
          color_hex: budget.category.colorHex,
        }
      : undefined,
    period_month: budget.periodMonth,
    period_year: budget.periodYear,
    limit_amount: limitAmount,
    spent_amount: Number(spentAmount.toFixed(2)),
    remaining_amount: remainingAmount,
    usage_percent: usagePercent,
    progress_bar_percent: Math.min(100, usagePercent),
    alert_status: alertStatus,
    alert_rules: { warning_percent: warningPercent, critical_percent: criticalPercent },
    created_at: budget.createdAt,
  };
}

async function enrichBudget(userId, budget) {
  const { start, end } = getJakartaMonthBounds(budget.periodMonth, budget.periodYear);
  const spent = await transactionRepository.sumExpenseByCategoryAndDateRange(
    userId,
    budget.categoryId,
    start,
    end
  );
  return computeBudgetMetrics(budget, spent);
}

async function list(userId, query = {}) {
  if (query.month && (Number(query.month) < 1 || Number(query.month) > 12)) {
    throw new AppError("Parameter month harus antara 1 sampai 12.", 400, "INVALID_FILTER");
  }

  const budgets = await budgetRepository.findAllByUser(userId, {
    q: query.q ? String(query.q).trim() : undefined,
    month: query.month,
    year: query.year,
  });

  return Promise.all(budgets.map((budget) => enrichBudget(userId, budget)));
}

async function getById(userId, budgetId) {
  const budget = await budgetRepository.findById(budgetId);
  if (!budget) {
    throw new AppError("Anggaran bulanan tidak ditemukan.", 404, "BUDGET_NOT_FOUND");
  }
  if (budget.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin mengakses anggaran ini.", 403, "FORBIDDEN");
  }
  return enrichBudget(userId, budget);
}

async function create(userId, payload) {
  const category = await categoryRepository.findById(payload.category_id);
  if (!category) {
    throw new AppError("Kategori tidak ditemukan.", 404, "CATEGORY_NOT_FOUND");
  }
  if (category.userId !== null && category.userId !== userId) {
    throw new AppError("Anda tidak memiliki akses ke kategori tersebut.", 403, "FORBIDDEN");
  }
  if (category.type !== "EXPENSE") {
    throw new AppError(
      "Anggaran bulanan hanya dapat dibuat untuk kategori bertipe EXPENSE.",
      422,
      "CATEGORY_TYPE_MISMATCH"
    );
  }

  const duplicate = await budgetRepository.findUniquePeriod(
    userId,
    payload.category_id,
    payload.period_month,
    payload.period_year
  );
  if (duplicate) {
    throw new AppError(
      "Anggaran untuk kategori dan periode bulan/tahun tersebut sudah ada.",
      409,
      "BUDGET_ALREADY_EXISTS"
    );
  }

  const created = await budgetRepository.create({
    userId,
    categoryId: payload.category_id,
    periodMonth: payload.period_month,
    periodYear: payload.period_year,
    limitAmount: payload.limit_amount,
    alertRules: payload.alert_rules,
  });

  return enrichBudget(userId, created);
}

async function update(userId, budgetId, payload) {
  const existing = await budgetRepository.findById(budgetId);
  if (!existing) {
    throw new AppError("Anggaran bulanan tidak ditemukan.", 404, "BUDGET_NOT_FOUND");
  }
  if (existing.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin mengubah anggaran ini.", 403, "FORBIDDEN");
  }

  const updated = await budgetRepository.updateById(budgetId, {
    ...(payload.limit_amount !== undefined ? { limitAmount: payload.limit_amount } : {}),
    ...(payload.alert_rules !== undefined ? { alertRules: payload.alert_rules } : {}),
  });

  return enrichBudget(userId, updated);
}

async function remove(userId, budgetId) {
  const existing = await budgetRepository.findById(budgetId);
  if (!existing) {
    throw new AppError("Anggaran bulanan tidak ditemukan.", 404, "BUDGET_NOT_FOUND");
  }
  if (existing.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin menghapus anggaran ini.", 403, "FORBIDDEN");
  }

  await budgetRepository.deleteById(budgetId);
  return { id: budgetId, deleted: true };
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  computeBudgetMetrics,
};
