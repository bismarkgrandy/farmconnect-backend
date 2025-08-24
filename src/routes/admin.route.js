import express from "express";
import {
  protectAdminRoute,
  protectRoute,
} from "../middleware/auth.middleware.js";
import {
  approveProduct,
  getFarmerStats,
  getPendingProducts,
} from "../controllers/admin.controller.js";

const router = express.Router();

router.get("/pending-products", getPendingProducts);
router.patch("/product/:id", approveProduct);
router.get("/farmer-stats", getFarmerStats);

export default router;
