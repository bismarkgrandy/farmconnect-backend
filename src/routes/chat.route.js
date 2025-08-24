import express from "express";
import {
  findOrCreateChat,
  getUserChats,
} from "../controllers/chat.controller.js";

const router = express.Router();

router.get("/:userId", getUserChats);
router.post("/find-chat", findOrCreateChat);

export default router;
