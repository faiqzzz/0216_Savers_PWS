const AppError = require("../utils/AppError");
const { getJakartaTodayString, advanceNextRunDate } = require("../utils/date");
const targetRepository = require("../repositories/targetRepository");
const recurringPlanRepository = require("../repositories/recurringPlanRepository");

function formatPlan(plan) {
  const nextRunDateStr =
    plan.nextRunDate instanceof Date
      ? plan.nextRunDate.toISOString().slice(0, 10)
      : String(plan.nextRunDate).slice(0, 10);
  const todayJakarta = getJakartaTodayString();

  return {
    id: plan.id,
    user_id: plan.userId,
    target_id: plan.targetId,
    target: plan.target
      ? {
          id: plan.target.id,
          title: plan.target.title,
          status: plan.target.status,
          target_amount: Number(plan.target.targetAmount),
          current_amount: Number(plan.target.currentAmount),
        }
      : undefined,
    title: plan.title,
    amount: Number(plan.amount),
    frequency: plan.frequency,
    next_run_date: nextRunDateStr,
    is_overdue: plan.isActive && nextRunDateStr < todayJakarta,
    is_active: plan.isActive,
    schedule_config: plan.scheduleConfig,
    created_at: plan.createdAt,
  };
}

async function list(userId, query = {}) {
  const validFreq = ["DAILY", "WEEKLY", "MONTHLY"];
  if (query.frequency && !validFreq.includes(query.frequency)) {
    throw new AppError("Filter frequency tidak valid (DAILY/WEEKLY/MONTHLY).", 400, "INVALID_FILTER");
  }

  let isActive;
  if (query.is_active === "true") isActive = true;
  if (query.is_active === "false") isActive = false;

  const plans = await recurringPlanRepository.findAllByUser(userId, {
    q: query.q ? String(query.q).trim() : undefined,
    frequency: query.frequency,
    isActive,
  });

  return plans.map(formatPlan);
}

async function getById(userId, planId) {
  const plan = await recurringPlanRepository.findById(planId);
  if (!plan) {
    throw new AppError("Rencana setoran berkala tidak ditemukan.", 404, "PLAN_NOT_FOUND");
  }
  if (plan.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin mengakses rencana ini.", 403, "FORBIDDEN");
  }
  return formatPlan(plan);
}

async function create(userId, payload) {
  const todayJakarta = getJakartaTodayString();
  if (payload.next_run_date < todayJakarta) {
    throw new AppError(
      `Tanggal jadwal berikutnya (next_run_date) tidak boleh kurang dari hari ini (${todayJakarta} WIB).`,
      422,
      "INVALID_NEXT_RUN_DATE"
    );
  }

  const target = await targetRepository.findById(payload.target_id);
  if (!target) {
    throw new AppError("Target tabungan tujuan tidak ditemukan.", 404, "TARGET_NOT_FOUND");
  }
  if (target.userId !== userId) {
    throw new AppError("Target tabungan tujuan bukan milik Anda.", 403, "FORBIDDEN");
  }

  const created = await recurringPlanRepository.create({
    userId,
    targetId: payload.target_id,
    title: payload.title,
    amount: payload.amount,
    frequency: payload.frequency,
    nextRunDate: new Date(`${payload.next_run_date}T00:00:00.000Z`),
    isActive: payload.is_active ?? true,
    scheduleConfig: payload.schedule_config ?? {},
  });

  return formatPlan(created);
}

async function update(userId, planId, payload) {
  const existing = await recurringPlanRepository.findById(planId);
  if (!existing) {
    throw new AppError("Rencana setoran berkala tidak ditemukan.", 404, "PLAN_NOT_FOUND");
  }
  if (existing.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin mengubah rencana ini.", 403, "FORBIDDEN");
  }

  if (payload.target_id) {
    const target = await targetRepository.findById(payload.target_id);
    if (!target) {
      throw new AppError("Target tabungan tujuan tidak ditemukan.", 404, "TARGET_NOT_FOUND");
    }
    if (target.userId !== userId) {
      throw new AppError("Target tabungan tujuan bukan milik Anda.", 403, "FORBIDDEN");
    }
  }

  const updated = await recurringPlanRepository.updateById(planId, {
    ...(payload.target_id !== undefined ? { targetId: payload.target_id } : {}),
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.amount !== undefined ? { amount: payload.amount } : {}),
    ...(payload.frequency !== undefined ? { frequency: payload.frequency } : {}),
    ...(payload.next_run_date !== undefined
      ? { nextRunDate: new Date(`${payload.next_run_date}T00:00:00.000Z`) }
      : {}),
    ...(payload.is_active !== undefined ? { isActive: payload.is_active } : {}),
    ...(payload.schedule_config !== undefined ? { scheduleConfig: payload.schedule_config } : {}),
  });

  return formatPlan(updated);
}

async function advanceSchedule(userId, planId) {
  const existing = await recurringPlanRepository.findById(planId);
  if (!existing) {
    throw new AppError("Rencana setoran berkala tidak ditemukan.", 404, "PLAN_NOT_FOUND");
  }
  if (existing.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin mengubah rencana ini.", 403, "FORBIDDEN");
  }

  const currentStr =
    existing.nextRunDate instanceof Date
      ? existing.nextRunDate.toISOString().slice(0, 10)
      : String(existing.nextRunDate).slice(0, 10);
  const anchorDay =
    existing.scheduleConfig && typeof existing.scheduleConfig.tgl === "number"
      ? existing.scheduleConfig.tgl
      : null;
  const nextStr = advanceNextRunDate(currentStr, existing.frequency, anchorDay);

  const updated = await recurringPlanRepository.updateById(planId, {
    nextRunDate: new Date(`${nextStr}T00:00:00.000Z`),
  });

  return formatPlan(updated);
}

async function remove(userId, planId) {
  const existing = await recurringPlanRepository.findById(planId);
  if (!existing) {
    throw new AppError("Rencana setoran berkala tidak ditemukan.", 404, "PLAN_NOT_FOUND");
  }
  if (existing.userId !== userId) {
    throw new AppError("Anda tidak memiliki izin menghapus rencana ini.", 403, "FORBIDDEN");
  }

  await recurringPlanRepository.deleteById(planId);
  return { id: planId, deleted: true };
}

module.exports = {
  list,
  getById,
  create,
  update,
  advanceSchedule,
  remove,
};
