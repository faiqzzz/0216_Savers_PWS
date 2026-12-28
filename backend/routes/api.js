const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");
const { requirePro } = require("../middlewares/rbacMiddleware");
const { authRateLimiter } = require("../middlewares/rateLimitMiddleware");
const validate = require("../middlewares/validateMiddleware");
const uploadMiddleware = require("../middlewares/uploadMiddleware");

const { idParamSchema } = require("../validators/common");
const {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  switchPlanSchema,
  updateProfileSchema,
} = require("../validators/authValidator");
const {
  createCategorySchema,
  updateCategorySchema,
  createTargetSchema,
  updateTargetSchema,
  createTransactionSchema,
  updateTransactionSchema,
  createRecurringPlanSchema,
  updateRecurringPlanSchema,
  createBudgetSchema,
  updateBudgetSchema,
  reportQuerySchema,
  chatRequestSchema,
} = require("../validators/saversValidator");

const authController = require("../controllers/authController");
const profileController = require("../controllers/profileController");
const dashboardController = require("../controllers/dashboardController");
const categoryController = require("../controllers/categoryController");
const targetController = require("../controllers/targetController");
const transactionController = require("../controllers/transactionController");
const recurringPlanController = require("../controllers/recurringPlanController");
const budgetController = require("../controllers/budgetController");
const reportController = require("../controllers/reportController");
const chatController = require("../controllers/chatController");

// Healthcheck endpoint untuk verifikasi VPS / Nginx / Tailscale / Gateway
router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Savers Web Service berjalan normal.",
    data: {
      service: "savers-web-service",
      status: "UP",
      timestamp: new Date().toISOString(),
    },
  });
});

// ================= AUTHENTICATION & TOKEN LIFECYCLE =================
router.post("/auth/register", authRateLimiter, validate(registerSchema), authController.register);
router.post("/auth/login", authRateLimiter, validate(loginSchema), authController.login);
router.post("/auth/refresh", authRateLimiter, validate(refreshTokenSchema), authController.refresh);
router.post("/auth/logout", validate(refreshTokenSchema), authController.logout);
router.post(
  "/auth/switch-plan",
  authMiddleware,
  validate(switchPlanSchema),
  authController.switchPlan
);

// ================= PROFILE & DASHBOARD =================
router.get("/profile", authMiddleware, profileController.getProfile);
router.patch("/profile", authMiddleware, validate(updateProfileSchema), profileController.updateProfile);
router.get("/dashboard", authMiddleware, dashboardController.getDashboard);

// ================= CATEGORIES (CRUDS) =================
router.get("/categories", authMiddleware, categoryController.listCategories);
router.get(
  "/categories/:id",
  authMiddleware,
  validate(idParamSchema, "params"),
  categoryController.getCategory
);
router.post(
  "/categories",
  authMiddleware,
  validate(createCategorySchema),
  categoryController.createCategory
);
router.put(
  "/categories/:id",
  authMiddleware,
  validate(idParamSchema, "params"),
  validate(updateCategorySchema),
  categoryController.updateCategory
);
router.delete(
  "/categories/:id",
  authMiddleware,
  validate(idParamSchema, "params"),
  categoryController.deleteCategory
);

// ================= SAVING TARGETS (CRUDS) =================
router.get("/targets", authMiddleware, targetController.listTargets);
router.get(
  "/targets/:id",
  authMiddleware,
  validate(idParamSchema, "params"),
  targetController.getTarget
);
router.post("/targets", authMiddleware, validate(createTargetSchema), targetController.createTarget);
router.put(
  "/targets/:id",
  authMiddleware,
  validate(idParamSchema, "params"),
  validate(updateTargetSchema),
  targetController.updateTarget
);
router.delete(
  "/targets/:id",
  authMiddleware,
  validate(idParamSchema, "params"),
  targetController.deleteTarget
);

// ================= TRANSACTIONS & RECEIPT UPLOAD (CRUDS) =================
router.get("/transactions", authMiddleware, transactionController.listTransactions);
router.get("/transactions/receipt", authMiddleware, transactionController.getReceipt);
router.post(
  "/transactions/receipt",
  authMiddleware,
  uploadMiddleware.single("receipt"),
  transactionController.uploadReceipt
);
router.get(
  "/transactions/:id",
  authMiddleware,
  validate(idParamSchema, "params"),
  transactionController.getTransaction
);
router.post(
  "/transactions",
  authMiddleware,
  validate(createTransactionSchema),
  transactionController.createTransaction
);
router.put(
  "/transactions/:id",
  authMiddleware,
  validate(idParamSchema, "params"),
  validate(updateTransactionSchema),
  transactionController.updateTransaction
);
router.delete(
  "/transactions/:id",
  authMiddleware,
  validate(idParamSchema, "params"),
  transactionController.deleteTransaction
);

// ================= RECURRING PLANS (CRUDS — PRO ONLY) =================
router.get("/recurring-plans", authMiddleware, requirePro, recurringPlanController.listPlans);
router.get(
  "/recurring-plans/:id",
  authMiddleware,
  requirePro,
  validate(idParamSchema, "params"),
  recurringPlanController.getPlan
);
router.post(
  "/recurring-plans",
  authMiddleware,
  requirePro,
  validate(createRecurringPlanSchema),
  recurringPlanController.createPlan
);
router.put(
  "/recurring-plans/:id",
  authMiddleware,
  requirePro,
  validate(idParamSchema, "params"),
  validate(updateRecurringPlanSchema),
  recurringPlanController.updatePlan
);
router.post(
  "/recurring-plans/:id/advance",
  authMiddleware,
  requirePro,
  validate(idParamSchema, "params"),
  recurringPlanController.advancePlan
);
router.delete(
  "/recurring-plans/:id",
  authMiddleware,
  requirePro,
  validate(idParamSchema, "params"),
  recurringPlanController.deletePlan
);

// ================= MONTHLY BUDGETS (CRUDS — PRO ONLY) =================
router.get("/budgets", authMiddleware, requirePro, budgetController.listBudgets);
router.get(
  "/budgets/:id",
  authMiddleware,
  requirePro,
  validate(idParamSchema, "params"),
  budgetController.getBudget
);
router.post(
  "/budgets",
  authMiddleware,
  requirePro,
  validate(createBudgetSchema),
  budgetController.createBudget
);
router.put(
  "/budgets/:id",
  authMiddleware,
  requirePro,
  validate(idParamSchema, "params"),
  validate(updateBudgetSchema),
  budgetController.updateBudget
);
router.delete(
  "/budgets/:id",
  authMiddleware,
  requirePro,
  validate(idParamSchema, "params"),
  budgetController.deleteBudget
);

// ================= HISTORICAL REPORTS =================
router.get(
  "/reports/summary",
  authMiddleware,
  validate(reportQuerySchema, "query"),
  reportController.getReportSummary
);

// ================= AI CHATBOT (OPENROUTER.AI — BONUS) =================
router.post("/chat", authMiddleware, validate(chatRequestSchema), chatController.chat);

module.exports = router;
