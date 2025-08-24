import express from "express";
import {
  getUserInfo,
  login,
  logout,
  resendOtp,
  signup,
  verifyOtpAndRegister,
  searchUsers,
} from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/verify-otp", verifyOtpAndRegister);
router.post("/resend-otp", resendOtp);
router.post("/login", login);
router.get("/user/me", protectRoute, getUserInfo);
router.get("/search-users", searchUsers);
router.post("/logout", logout);

export default router;
