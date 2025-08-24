import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  addToCart,
  clearCart,
  getCartItems,
  removeCartItem,
  updateCartItem,
} from "../controllers/cart.controller.js";

const router = express.Router();

router.get("/:userId", getCartItems);
router.post("/add/:userId", addToCart);
router.patch("/update/:userId/:id", updateCartItem);
router.delete("/delete/:userId/:id", removeCartItem);
router.delete("/delete/:userId", clearCart);

export default router;
