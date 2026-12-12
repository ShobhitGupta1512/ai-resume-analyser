import jwt from "jsonwebtoken";

// ─────────────────────────────────────────────────────────────
// 🔐 ENV CONFIG
// ─────────────────────────────────────────────────────────────
const ACCESS_SECRET  = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET;
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET;

const ACCESS_EXPIRY  = process.env.JWT_EXPIRES_IN || "15m";
const REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRES_IN || "7d";

const ISSUER   = "ai-resume-analyser";
const AUDIENCE = "user";

// ─────────────────────────────────────────────────────────────
// 🧱 VALIDATION
// ─────────────────────────────────────────────────────────────
if (!ACCESS_SECRET) {
  throw new Error("JWT_ACCESS_SECRET (or JWT_SECRET) is not set in environment variables.");
}

if (!REFRESH_SECRET) {
  throw new Error("REFRESH_TOKEN_SECRET is not set in environment variables.");
}

// ─────────────────────────────────────────────────────────────
// 🧾 PAYLOAD BUILDER
// ─────────────────────────────────────────────────────────────
const buildPayload = (userId) => ({
  sub: userId.toString(),  // standard JWT subject
});

// ─────────────────────────────────────────────────────────────
// 🔑 ACCESS TOKEN
// ─────────────────────────────────────────────────────────────
export const generateAccessToken = (userId) => {
  return jwt.sign(
    buildPayload(userId),
    ACCESS_SECRET,
    {
      expiresIn: ACCESS_EXPIRY,
      algorithm: "HS256",
      issuer: ISSUER,
      audience: AUDIENCE,
    }
  );
};

export const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, ACCESS_SECRET, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
  } catch (err) {
    throw new Error("Invalid or expired access token");
  }
};

// ─────────────────────────────────────────────────────────────
// 🔄 REFRESH TOKEN
// ─────────────────────────────────────────────────────────────
export const generateRefreshToken = (userId) => {
  return jwt.sign(
    buildPayload(userId),
    REFRESH_SECRET,
    {
      expiresIn: REFRESH_EXPIRY,
      algorithm: "HS256",
      issuer: ISSUER,
      audience: AUDIENCE,
    }
  );
};

export const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, REFRESH_SECRET, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    });
  } catch (err) {
    throw new Error("Invalid or expired refresh token");
  }
};

// ─────────────────────────────────────────────────────────────
// 🔁 BACKWARD COMPATIBILITY (IMPORTANT)
// ─────────────────────────────────────────────────────────────

// If your existing code still uses these:
export const generateToken = generateAccessToken;
export const verifyToken   = verifyAccessToken;