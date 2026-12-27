const AppError = require("../utils/AppError");

function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const formattedErrors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
      }));

      return next(
        new AppError(
          "Validasi input gagal. Periksa kembali data yang dikirim.",
          422,
          "VALIDATION_ERROR",
          formattedErrors
        )
      );
    }

    req[source] = result.data;
    return next();
  };
}

module.exports = validate;
