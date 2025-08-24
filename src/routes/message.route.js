import express from "express";
import {
  deleteMessage,
  editMessage,
  getMessages,
  markAsRead,
  sendMessage,
} from "../controllers/message.controller.js";

const router = express.Router();

router.post("/send", sendMessage);
router.get("/:chatId", getMessages);
router.patch("/:messageId", markAsRead);
router.put("/:messageId", editMessage);
router.delete("/:messageId", deleteMessage);

export default router;
