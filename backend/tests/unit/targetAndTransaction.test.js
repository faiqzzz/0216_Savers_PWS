const { sequelize } = require("../../config/db");
const targetService = require("../../services/targetService");
const transactionService = require("../../services/transactionService");
const { computeBudgetMetrics } = require("../../services/budgetService");
const { advanceNextRunDate } = require("../../utils/date");

const userRepository = require("../../repositories/userRepository");
const categoryRepository = require("../../repositories/categoryRepository");
const targetRepository = require("../../repositories/targetRepository");
const transactionRepository = require("../../repositories/transactionRepository");

describe("Unit Test: TargetService, TransactionService (5-Case Reconciliation), Budget & Date Rules", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("evaluateTargetStatus: handles ACTIVE -> COMPLETED and COMPLETED -> PAUSED deterministically", () => {
    expect(targetService.evaluateTargetStatus("ACTIVE", 1000000, 1000000)).toBe("COMPLETED");
    expect(targetService.evaluateTargetStatus("ACTIVE", 1500000, 1000000)).toBe("COMPLETED");
    expect(targetService.evaluateTargetStatus("COMPLETED", 900000, 1000000)).toBe("PAUSED");
    expect(targetService.evaluateTargetStatus("PAUSED", 500000, 1000000)).toBe("PAUSED");
  });

  test("targetService.create: blocks 4th ACTIVE target for STANDARD role (403)", async () => {
    jest.spyOn(sequelize, "transaction").mockImplementation(async (cb) => cb({}));
    jest
      .spyOn(userRepository, "lockUserRowForUpdate")
      .mockResolvedValue({ id: "u1", role: "STANDARD", isActive: true });
    jest
      .spyOn(categoryRepository, "findById")
      .mockResolvedValue({ id: "c1", userId: null, type: "SAVING" });
    jest.spyOn(targetRepository, "countActiveByUser").mockResolvedValue(3);
    const createSpy = jest.spyOn(targetRepository, "create").mockResolvedValue({});

    await expect(
      targetService.create("u1", {
        category_id: "c1",
        title: "Target Ke-4",
        target_amount: 5000000,
        deadline: "2028-12-31",
      })
    ).rejects.toMatchObject({ statusCode: 403, code: "STANDARD_TARGET_LIMIT_REACHED" });

    expect(createSpy).not.toHaveBeenCalled();
  });

  test("targetService.remove: rejects deleting target that still has DEPOSIT transactions (409)", async () => {
    jest.spyOn(targetRepository, "findById").mockResolvedValue({ id: "t1", userId: "u1" });
    jest.spyOn(targetRepository, "countDepositTransactions").mockResolvedValue(2);

    await expect(targetService.remove("u1", "t1")).rejects.toMatchObject({
      statusCode: 409,
      code: "TARGET_HAS_DEPOSITS",
    });
  });

  test("transactionService.update (Case 2): moves DEPOSIT from Target A to Target B atomically", async () => {
    jest.spyOn(sequelize, "transaction").mockImplementation(async (cb) => cb({}));
    jest
      .spyOn(categoryRepository, "findById")
      .mockResolvedValue({ id: "cat-sav", userId: null, type: "SAVING" });
    jest.spyOn(targetRepository, "lockTargetRowsForUpdate").mockResolvedValue([
      { id: "target-A", userId: "u1", targetAmount: 1000000, currentAmount: 1000000, status: "COMPLETED" },
      { id: "target-B", userId: "u1", targetAmount: 500000, currentAmount: 0, status: "ACTIVE" },
    ]);
    const updateTargetSpy = jest.spyOn(targetRepository, "updateById").mockResolvedValue({});
    jest.spyOn(transactionRepository, "findById").mockResolvedValue({
      id: "trx-1",
      userId: "u1",
      type: "DEPOSIT",
      targetId: "target-A",
      categoryId: "cat-sav",
      amount: 500000,
      note: "Setoran",
      transactionDate: new Date(),
      extraAttributes: {},
    });
    jest.spyOn(transactionRepository, "updateById").mockImplementation(async (id, data) => ({
      id,
      userId: "u1",
      ...data,
      createdAt: new Date(),
    }));

    const result = await transactionService.update("u1", "trx-1", {
      type: "DEPOSIT",
      target_id: "target-B",
      amount: 500000,
    });

    expect(updateTargetSpy).toHaveBeenCalledWith(
      "target-A",
      { currentAmount: 500000, status: "PAUSED" },
      expect.anything()
    );
    expect(updateTargetSpy).toHaveBeenCalledWith(
      "target-B",
      { currentAmount: 500000, status: "COMPLETED" },
      expect.anything()
    );
    expect(result.target_id).toBe("target-B");
  });

  test("transactionService.create: rejects future transaction_date (422)", async () => {
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    await expect(
      transactionService.create("u1", {
        type: "EXPENSE",
        category_id: "c1",
        amount: 25000,
        transaction_date: futureDate,
      })
    ).rejects.toMatchObject({ statusCode: 422, code: "FUTURE_TRANSACTION_DATE" });
  });

  test("advanceNextRunDate: handles MONTHLY anchor_day 31 across February without date drift", () => {
    expect(advanceNextRunDate("2027-01-31", "MONTHLY", 31)).toBe("2027-02-28");
    expect(advanceNextRunDate("2027-02-28", "MONTHLY", 31)).toBe("2027-03-31");
    expect(advanceNextRunDate("2028-01-31", "MONTHLY", 31)).toBe("2028-02-29");
  });

  test("computeBudgetMetrics: flags WARNING and CRITICAL (>100% overbudget) accurately", () => {
    const budget = {
      id: "b1",
      userId: "u1",
      categoryId: "c2",
      periodMonth: 12,
      periodYear: 2026,
      limitAmount: 1000000,
      alertRules: { warning_percent: 80, critical_percent: 100 },
      createdAt: new Date(),
    };

    const warning = computeBudgetMetrics(budget, 850000);
    expect(warning.alert_status).toBe("WARNING");
    expect(warning.usage_percent).toBe(85);

    const overbudget = computeBudgetMetrics(budget, 1250000);
    expect(overbudget.alert_status).toBe("CRITICAL");
    expect(overbudget.usage_percent).toBe(125);
    expect(overbudget.remaining_amount).toBe(-250000);
    expect(overbudget.progress_bar_percent).toBe(100);
  });
});
