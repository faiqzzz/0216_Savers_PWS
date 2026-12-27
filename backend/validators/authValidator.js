const { z } = require("zod");
const { jsonObjectSchema } = require("./common");

const registerSchema = z
  .object({
    name: z
      .string({ required_error: "Nama lengkap wajib diisi." })
      .trim()
      .min(1, "Nama lengkap tidak boleh kosong.")
      .max(100, "Nama lengkap maksimal 100 karakter."),
    email: z
      .string({ required_error: "Email wajib diisi." })
      .trim()
      .toLowerCase()
      .email("Format alamat email tidak valid.")
      .max(150, "Email maksimal 150 karakter."),
    password: z
      .string({ required_error: "Kata sandi wajib diisi." })
      .min(8, "Kata sandi minimal 8 karakter.")
      .max(72, "Kata sandi maksimal 72 karakter (batas efektif bcrypt)."),
    confirm_password: z.string({ required_error: "Konfirmasi kata sandi wajib diisi." }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Konfirmasi kata sandi tidak cocok dengan kata sandi.",
    path: ["confirm_password"],
  });

const loginSchema = z.object({
  email: z
    .string({ required_error: "Email wajib diisi." })
    .trim()
    .toLowerCase()
    .email("Format alamat email tidak valid."),
  password: z
    .string({ required_error: "Kata sandi wajib diisi." })
    .min(1, "Kata sandi wajib diisi."),
});

const refreshTokenSchema = z.object({
  refresh_token: z
    .string({ required_error: "refresh_token wajib disertakan." })
    .min(10, "Format refresh_token tidak valid."),
});

const switchPlanSchema = z.object({
  role: z.enum(["STANDARD", "PRO"], {
    errorMap: () => ({ message: "Role tujuan harus STANDARD atau PRO." }),
  }),
});

const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Nama tidak boleh kosong.")
      .max(100, "Nama maksimal 100 karakter.")
      .optional(),
    preferences: jsonObjectSchema.optional(),
  })
  .refine((data) => data.name !== undefined || data.preferences !== undefined, {
    message: "Minimal satu field (name atau preferences) harus dikirim.",
  });

module.exports = {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  switchPlanSchema,
  updateProfileSchema,
};
