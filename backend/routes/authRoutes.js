
import express from "express";

import {
  registerUser,
  verifyEmail,
  resendOtp,
  loginUser,
  verifyLogin,
  refreshAccessToken,
  logout,
  getMe,
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// ========================================
// PUBLIC AUTHENTICATION ROUTES
// ========================================

// Registration and Email Verification
router.post("/register", registerUser);
router.post("/verify-email", verifyEmail);
router.post("/resend-otp", resendOtp);

// Login Authentication (2-Step)
router.post("/login", loginUser);
router.post("/verify-login", verifyLogin);

// Token Management
router.post("/refresh", refreshAccessToken);
router.post("/logout", logout);

// ========================================
// PROTECTED AUTHENTICATION ROUTES
// ========================================

router.get("/me", protect, getMe);

export default router;
