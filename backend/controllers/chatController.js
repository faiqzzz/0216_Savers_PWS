const chatService = require("../services/chatService");
const { sendSuccess } = require("../utils/response");

async function chat(req, res, next) {
  try {
    const data = await chatService.sendMessage(req.user.id, req.body);
    return sendSuccess(res, "Respons Savers AI Assistant berhasil dibuat.", data);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  chat,
};
