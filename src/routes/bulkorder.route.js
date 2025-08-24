import express from "express";
import {
  bulkOrderWebhook,
  createBulkOrder,
  getBulkOrders,
  getFarmerBulkOrders,
  getUserJoinedBulkOrders,
  joinBulkOrder,
} from "../controllers/bulkOrder.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";
const router = express.Router();

router.post("/create", createBulkOrder);
router.get("/", getBulkOrders);
router.post("/join", joinBulkOrder);
router.post("/bulkorder-webhook", bulkOrderWebhook);
router.get("/my-bulk-orders/:farmerId", getFarmerBulkOrders);

router.get("/joined/:userId", getUserJoinedBulkOrders);

export default router;
