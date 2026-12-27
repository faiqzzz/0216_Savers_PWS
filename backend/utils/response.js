function sendSuccess(res, message, data = null, meta = undefined, statusCode = 200) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== undefined) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

function sendCreated(res, message, data = null) {
  return sendSuccess(res, message, data, undefined, 201);
}

function sendError(res, message, statusCode = 500, code = "INTERNAL_ERROR", errors = undefined) {
  const payload = {
    success: false,
    message,
    code,
  };
  if (errors !== undefined && errors !== null) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
  sendCreated,
  sendError,
};
