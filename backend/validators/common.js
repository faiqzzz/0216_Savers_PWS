const { z } = require("zod");

const MAX_JSONB_BYTES = 16 * 1024; // 16 KB (SRS DBR-JSON-1)
const MAX_AMOUNT = 9999999999999.99;

const uuidSchema = z.string().uuid("Format UUID tidak valid.");

const idParamSchema = z.object({
  id: uuidSchema,
});

const jsonObjectSchema = z
  .unknown()
  .default({})
  .refine(
    (val) => val !== null && typeof val === "object" && !Array.isArray(val),
    "Field JSONB harus berupa objek JSON yang valid (bukan array atau tipe primitif)."
  )
  .refine(
    (val) => Buffer.byteLength(JSON.stringify(val), "utf8") <= MAX_JSONB_BYTES,
    "Ukuran objek JSONB melebihi batas maksimal 16 KB."
  );

const positiveAmountSchema = z.coerce
  .number({ invalid_type_error: "Nominal harus berupa angka." })
  .min(0.01, "Nominal harus minimal 0.01.")
  .max(MAX_AMOUNT, `Nominal tidak boleh melebihi ${MAX_AMOUNT}.`);

const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

module.exports = {
  MAX_JSONB_BYTES,
  MAX_AMOUNT,
  uuidSchema,
  idParamSchema,
  jsonObjectSchema,
  positiveAmountSchema,
  dateOnlySchema,
};
