/**
 * middleware/rateLimiter.js
 * Request limits per IP address. Requires: npm install express-rate-limit
 */

import rateLimit from "express-rate-limit";

const MINUTE = 60 * 1000;

const createLimiter = ({ windowMs, limit, message, ...options }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders:   false,
    handler(req, res) {
      res.status(429).json({ success: false, error: message });
    },
    ...options,
  });

// General protection for the whole API
export const apiLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit:    300,
  message:  "Too many requests. Please try again in a few minutes.",
});

// Login and register: only failed attempts count
export const authLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit:    10,
  message:  "Too many attempts. Please try again in 15 minutes.",
  skipSuccessfulRequests: true,
});

// Sending and verifying OTPs
export const otpLimiter = createLimiter({
  windowMs: 10 * MINUTE,
  limit:    5,
  message:  "Too many OTP requests. Please try again in 10 minutes.",
});