import express from "express";
import {
  getBuyerOrders,
  getUserOrders,
  markOrderAsDelivered,
  paystackWebhook,
  placeOrder,
} from "../controllers/order.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/place-order/:userId", placeOrder);
router.post("/paystack-webhook", paystackWebhook);
router.patch("/confirm-delivery", markOrderAsDelivered);
router.get("/my-orders/:farmerId", getUserOrders);
router.get("/buyer-orders/:buyerId", getBuyerOrders);
export default router;
