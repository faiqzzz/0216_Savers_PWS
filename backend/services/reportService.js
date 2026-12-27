const AppError = require("../utils/AppError");
const { getJakartaTodayString, getJakartaDayBounds } = require("../utils/date");
const userRepository = require("../repositories/userRepository");
const targetRepository = require("../repositories/targetRepository");
const transactionRepository = require("../repositories/transactionRepository");
const { formatTransaction } = require("./transactionService");

const MAX_REPORT_DAYS = 366;
const MAX_REPORT_ROWS = 5000;

async function getHistoricalSummary(userId, { from, to, format = "json" }) {
  const todayJakarta = getJakartaTodayString();

  if (from > to) {
    throw new AppError("Rentang tanggal tidak valid: from harus <= to.", 422, "INVALID_DATE_RANGE");
  }
  if (to > todayJakarta) {
    throw new AppError(
      `Tanggal akhir laporan tidak boleh melebihi hari ini (${todayJakarta} WIB).`,
      422,
      "FUTURE_REPORT_DATE"
    );
  }

  const fromDateUtc = new Date(`${from}T00:00:00.000Z`);
  const toDateUtc = new Date(`${to}T00:00:00.000Z`);
  const diffDays = Math.floor((toDateUtc - fromDateUtc) / (1000 * 60 * 60 * 24)) + 1;
  if (diffDays > MAX_REPORT_DAYS) {
    throw new AppError(
      `Rentang laporan maksimal adalah ${MAX_REPORT_DAYS} hari. Silakan persempit periode.`,
      422,
      "REPORT_RANGE_TOO_WIDE"
    );
  }

  if (format === "pdf") {
    const user = await userRepository.findRoleStatusById(userId);
    if (!user || !user.isActive) {
      throw new AppError("Akun tidak aktif.", 401, "ACCOUNT_INACTIVE");
    }
    if (user.role !== "PRO") {
      throw new AppError(
        "Ekspor laporan format PDF eksklusif untuk pengguna PRO.",
        403,
        "PRO_REQUIRED_FOR_PDF"
      );
    }
  }

  const startBound = getJakartaDayBounds(from).start;
  const endBound = getJakartaDayBounds(to).end;

  const rowCount = await transactionRepository.countByDateRange(userId, startBound, endBound);
  if (rowCount > MAX_REPORT_ROWS) {
    throw new AppError(
      `Jumlah transaksi periode (${rowCount}) melebihi batas maksimal ${MAX_REPORT_ROWS} baris. Persempit rentang tanggal.`,
      422,
      "REPORT_TOO_MANY_ROWS"
    );
  }

  const [transactions, targets, historicalDepositMap] = await Promise.all([
    transactionRepository.findAllByUser(userId, { from: startBound, to: endBound }),
    targetRepository.findAllByUser(userId),
    transactionRepository.sumDepositsUpToDateByTarget(userId, endBound),
  ]);

  let totalIncome = 0;
  let totalExpense = 0;
  let totalDepositPeriod = 0;

  for (const trx of transactions) {
    const amt = Number(trx.amount);
    if (trx.type === "INCOME") totalIncome += amt;
    else if (trx.type === "EXPENSE") totalExpense += amt;
    else if (trx.type === "DEPOSIT") totalDepositPeriod += amt;
  }

  const targetPositions = targets.map((t) => {
    const historicalAmount = historicalDepositMap.get(t.id) || 0;
    const targetAmount = Number(t.targetAmount);
    return {
      target_id: t.id,
      title: t.title,
      status: t.status,
      target_amount: targetAmount,
      historical_balance_as_of_to: Number(historicalAmount.toFixed(2)),
      progress_percent:
        targetAmount > 0
          ? Math.min(100, Number(((historicalAmount / targetAmount) * 100).toFixed(2)))
          : 0,
    };
  });

  const formattedTransactions = transactions.map(formatTransaction);

  return {
    period: { from, to, days: diffDays, timezone: "Asia/Jakarta" },
    format,
    summary: {
      total_income: Number(totalIncome.toFixed(2)),
      total_expense: Number(totalExpense.toFixed(2)),
      net_cashflow: Number((totalIncome - totalExpense).toFixed(2)),
      total_deposit_period: Number(totalDepositPeriod.toFixed(2)),
      transaction_count: formattedTransactions.length,
    },
    target_positions: targetPositions,
    transactions: formattedTransactions,
  };
}

module.exports = {
  getHistoricalSummary,
};
