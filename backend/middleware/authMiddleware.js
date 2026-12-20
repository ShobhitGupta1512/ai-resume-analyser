import { verifyAccessToken } from "../utils/tokens.js";
import User from "../models/User.js";

// ── PROTECT (JWT Auth) ─────────────────────────────────────
export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    const bearerMatch =
      typeof header === "string" ? header.match(/^Bearer\s+(\S+)$/i) : null;

    if (!bearerMatch) {
      return res.status(401).json({
        success: false,
        message: "No access token provided",
      });
    }

    const token = bearerMatch[1];

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message:
          err.name === "TokenExpiredError"
            ? "Access token expired"
            : "Invalid access token",
      });
    }

    if (typeof payload.sub !== "string" || !payload.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token",
      });
    }

    req.user = {
      id: payload.sub,
      role: payload.role || "user",
    };

    next();
  } catch (err) {
    next(err);
  }
};

// ── ADMIN GUARD ────────────────────────────────────────────
export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }
  next();
};

// ── LOAD FULL USER (Optional, DB hit) ──────────────────────
export const loadUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select(
      "-password -otp -refreshTokens"
    );

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account not found or inactive",
      });
    }

    req.fullUser = user;
    next();
  } catch (err) {
    next(err);
  }
};