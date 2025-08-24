import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  answerCall,
  endCall,
  initiateCall,
} from "../controllers/call.controller.js";

const router = express.Router();

router.post("/initiate-call", protectRoute, initiateCall);
router.patch("/:callId", protectRoute, answerCall);
router.patch("/:id", protectRoute, endCall);

export default router;
