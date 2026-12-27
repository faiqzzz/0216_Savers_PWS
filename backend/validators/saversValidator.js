const { z } = require("zod");
const {
  uuidSchema,
  jsonObjectSchema,
  positiveAmountSchema,
  dateOnlySchema,
} = require("./common");

const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Format color_hex harus #RRGGBB (contoh: #2B54A3).")
  .nullable()
  .optional();

// Categories
const createCategorySchema = z.object({
  name: z
    .string({ required_error: "Nama kategori wajib diisi." })
    .trim()
    .min(1, "Nama kategori tidak boleh kosong.")
    .max(80, "Nama kategori maksimal 80 karakter."),
  type: z.enum(["INCOME", "EXPENSE", "SAVING"], {
    errorMap: () => ({ message: "Tipe kategori harus INCOME, EXPENSE, atau SAVING." }),
  }),
  icon: z.string().trim().max(50, "Nama ikon maksimal 50 karakter.").nullable().optional(),
  color_hex: hexColorSchema,
  metadata: jsonObjectSchema.optional(),
});

const updateCategorySchema = createCategorySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "Minimal satu field harus dikirim untuk pembaruan kategori."
);

// Saving Targets
const createTargetSchema = z.object({
  category_id: uuidSchema,
  title: z
    .string({ required_error: "Judul target wajib diisi." })
    .trim()
    .min(1, "Judul target tidak boleh kosong.")
    .max(120, "Judul target maksimal 120 karakter."),
  target_amount: positiveAmountSchema,
  deadline: dateOnlySchema,
  custom_fields: jsonObjectSchema.optional(),
});

const updateTargetSchema = z
  .object({
    category_id: uuidSchema.optional(),
    title: z.string().trim().min(1).max(120).optional(),
    target_amount: positiveAmountSchema.optional(),
    deadline: dateOnlySchema.optional(),
    status: z.enum(["ACTIVE", "PAUSED"]).optional(),
    custom_fields: jsonObjectSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, "Minimal satu field harus dikirim untuk update target.");

// Transactions
const createTransactionSchema = z.object({
  type: z.enum(["DEPOSIT", "INCOME", "EXPENSE"], {
    errorMap: () => ({ message: "Tipe transaksi harus DEPOSIT, INCOME, atau EXPENSE." }),
  }),
  category_id: uuidSchema,
  target_id: uuidSchema.nullable().optional(),
  amount: positiveAmountSchema,
  note: z.string().max(500, "Catatan maksimal 500 karakter.").nullable().optional(),
  transaction_date: z.string().datetime({ offset: true }).optional(),
  extra_attributes: jsonObjectSchema.optional(),
});

const updateTransactionSchema = createTransactionSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "Minimal satu field harus dikirim untuk update transaksi."
);

// Recurring Plans (PRO)
const createRecurringPlanSchema = z.object({
  target_id: uuidSchema,
  title: z
    .string({ required_error: "Judul rencana berkala wajib diisi." })
    .trim()
    .min(1)
    .max(120),
  amount: positiveAmountSchema,
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY"], {
    errorMap: () => ({ message: "Frekuensi harus DAILY, WEEKLY, atau MONTHLY." }),
  }),
  next_run_date: dateOnlySchema,
  is_active: z.boolean().optional().default(true),
  schedule_config: jsonObjectSchema.optional(),
});

const updateRecurringPlanSchema = createRecurringPlanSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  "Minimal satu field harus dikirim untuk update rencana berkala."
);

// Monthly Budgets (PRO) — SRS FR-BGT-1 normalisasi {} -> default & validasi 0 <= warning < critical <= 100
const alertRulesSchema = jsonObjectSchema
  .optional()
  .transform((val) => {
    if (!val || Object.keys(val).length === 0) {
      return { warning_percent: 80, critical_percent: 100 };
    }
    return val;
  })
  .refine(
    (val) =>
      typeof val.warning_percent === "number" &&
      typeof val.critical_percent === "number" &&
      !Number.isNaN(val.warning_percent) &&
      !Number.isNaN(val.critical_percent) &&
      val.warning_percent >= 0 &&
      val.warning_percent < val.critical_percent &&
      val.critical_percent <= 100,
    "alert_rules wajib berisi angka valid dengan syarat 0 <= warning_percent < critical_percent <= 100."
  );

const createBudgetSchema = z.object({
  category_id: uuidSchema,
  period_month: z.coerce.number().int().min(1, "Bulan harus 1-12.").max(12, "Bulan harus 1-12."),
  period_year: z.coerce
    .number()
    .int()
    .min(2024, "Tahun minimal 2024.")
    .max(2100, "Tahun maksimal 2100."),
  limit_amount: positiveAmountSchema,
  alert_rules: alertRulesSchema,
});

const updateBudgetSchema = z
  .object({
    limit_amount: positiveAmountSchema.optional(),
    alert_rules: alertRulesSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, "Minimal limit_amount atau alert_rules harus dikirim.");

// Reports
const reportQuerySchema = z.object({
  from: dateOnlySchema,
  to: dateOnlySchema,
  format: z.enum(["json", "csv", "pdf"]).optional().default("json"),
});

// Chatbot OpenRouter.ai
const chatRequestSchema = z.object({
  message: z
    .string({ required_error: "Pesan chatbot wajib diisi." })
    .trim()
    .min(1, "Pesan tidak boleh kosong.")
    .max(1500, "Pesan maksimal 1500 karakter."),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(2000),
      })
    )
    .max(12, "Riwayat chat maksimal 12 pesan terakhir.")
    .optional()
    .default([]),
});

module.exports = {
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
};
