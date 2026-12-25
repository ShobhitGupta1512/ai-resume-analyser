
import express from "express";

import {
  registerUser,
  verifyEmail,
  resendOtp,
  loginUser,
  verifyLogin,
  requestPasswordReset,
  resendPasswordResetOtp,
  verifyPasswordResetOtp,
  resetPassword,
  refreshAccessToken,
  logout,
  getMe,
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authLimiter, otpLimiter } from "../middleware/rateLimiter.js";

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

// Password reset (request, verify, then set a new password)
router.post("/forgot-password", otpLimiter, requestPasswordReset);
router.post("/resend-password-reset", otpLimiter, resendPasswordResetOtp);
router.post("/verify-password-reset", otpLimiter, verifyPasswordResetOtp);
router.post("/reset-password", authLimiter, resetPassword);

// Token Management
router.post("/refresh", refreshAccessToken);
router.post("/logout", logout);

// ========================================
// PROTECTED AUTHENTICATION ROUTES
// ========================================

router.get("/me", protect, getMe);

export default router;
