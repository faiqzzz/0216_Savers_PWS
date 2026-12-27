const { getJakartaMonthYear, getJakartaMonthBounds } = require("../utils/date");
const userRepository = require("../repositories/userRepository");
const targetRepository = require("../repositories/targetRepository");
const transactionRepository = require("../repositories/transactionRepository");
const budgetService = require("./budgetService");
const recurringPlanService = require("./recurringPlanService");
const { formatTarget } = require("./targetService");

async function getSummary(userId) {
  const user = await userRepository.findRoleStatusById(userId);
  const role = user ? user.role : "STANDARD";

  const { month, year } = getJakartaMonthYear();
  const { start, end } = getJakartaMonthBounds(month, year);

  const [targets, monthlyIncome, monthlyExpense, monthlyDeposit] = await Promise.all([
    targetRepository.findAllByUser(userId),
    transactionRepository.sumByTypeAndDateRange(userId, "INCOME", start, end),
    transactionRepository.sumByTypeAndDateRange(userId, "EXPENSE", start, end),
    transactionRepository.sumByTypeAndDateRange(userId, "DEPOSIT", start, end),
  ]);

  const totalSavings = Number(
    targets.reduce((acc, t) => acc + Number(t.currentAmount || 0), 0).toFixed(2)
  );
  const netCashflow = Number((monthlyIncome - monthlyExpense).toFixed(2));

  const formattedTargets = targets.map(formatTarget);
  const priorityTargets = formattedTargets
    .filter((t) => t.status === "ACTIVE")
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 3);

  const summary = {
    role,
    period: { month, year, timezone: "Asia/Jakarta" },
    total_savings: totalSavings,
    monthly_income: Number(monthlyIncome.toFixed(2)),
    monthly_expense: Number(monthlyExpense.toFixed(2)),
    monthly_deposit: Number(monthlyDeposit.toFixed(2)),
    net_cashflow: netCashflow,
    target_counts: {
      total: formattedTargets.length,
      active: formattedTargets.filter((t) => t.status === "ACTIVE").length,
      completed: formattedTargets.filter((t) => t.status === "COMPLETED").length,
      paused: formattedTargets.filter((t) => t.status === "PAUSED").length,
    },
    priority_targets: priorityTargets,
    pro_analytics: null,
  };

  if (role === "PRO") {
    const [budgets, plans] = await Promise.all([
      budgetService.list(userId, { month, year }),
      recurringPlanService.list(userId, { is_active: "true" }),
    ]);

    summary.pro_analytics = {
      monthly_budgets: budgets,
      warning_or_critical_budgets: budgets.filter((b) => b.alert_status !== "NORMAL").length,
      active_recurring_plans: plans.slice(0, 5),
      total_active_recurring_plans: plans.length,
    };
  }

  return summary;
}

module.exports = {
  getSummary,
};
