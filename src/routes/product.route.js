import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  filterProducts,
  getApprovedProducts,
  getProductById,
  listProduct,
  deleteProduct,
} from "../controllers/product.controller.js";

const router = express.Router();

// Route to get all approved products for buyers (paginated)
router.get("/approved", getApprovedProducts);
router.get("/search", filterProducts);
router.get("/:id", getProductById);
router.post("/list-product", listProduct);
router.delete("/delist", deleteProduct);

export default router;
