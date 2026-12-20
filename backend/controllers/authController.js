import User from "../models/User.js";
import {
  generateOTP,
  hashOTP,
  sendOTPEmail,
  verifyOTP as compareOTP,
} from "../utils/email/otpMailer.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/tokens.js";

// ── Cookie config ─────────────────────────
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const clearRefreshCookie = (res) => {
  res.clearCookie("refreshToken", {
    httpOnly: COOKIE_OPTIONS.httpOnly,
    secure: COOKIE_OPTIONS.secure,
    sameSite: COOKIE_OPTIONS.sameSite,
    path: COOKIE_OPTIONS.path,
  });
};

const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const setOtp = async (user, otp, purpose) => {
  user.otp = {
    code: await hashOTP(otp),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    purpose,
    attempts: 0,
  };
};

const invalidateOtp = async (user, purpose) => {
  user.otp = {
    code: null,
    expiresAt: null,
    purpose,
    attempts: 5,
  };
  await user.save();
};

const validateOtp = async (user, otp, purpose) => {
  const data = user.otp;

  if (!data?.code || data.purpose !== purpose) {
    return { status: 400, message: "Invalid OTP request" };
  }

  if (!data.expiresAt || Date.now() >= data.expiresAt.getTime()) {
    await invalidateOtp(user, purpose);
    return { status: 400, message: "OTP expired" };
  }

  const attempts = Number.isInteger(data.attempts) ? data.attempts : 0;
  if (attempts >= 5) {
    await invalidateOtp(user, purpose);
    return { status: 429, message: "Too many invalid OTP attempts" };
  }

  data.attempts = attempts + 1;
  const isValid =
    /^\d{6}$/.test(String(otp)) && (await compareOTP(String(otp), data.code));
  if (!isValid) {
    if (data.attempts >= 5) {
      await invalidateOtp(user, purpose);
      return { status: 429, message: "Too many invalid OTP attempts" };
    }

    await user.save();
    return { status: 400, message: "Invalid OTP" };
  }

  return null;
};

//
// 🚀 REGISTER
//
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    const cleanEmail = normalizeEmail(email);
    const cleanName = typeof name === "string" ? name.trim() : "";

    if (
      !cleanName ||
      !isValidEmail(cleanEmail) ||
      typeof password !== "string" ||
      !password
    )
      return res.status(400).json({ message: "All fields required" });

    const existing = await User.findOne({ email: cleanEmail }).select(
      "+password"
    );
    if (existing?.isEmailVerified)
      return res.status(409).json({ message: "User already exists" });

    const otp = generateOTP();
    const user =
      existing ||
      new User({
        name: cleanName,
        email: cleanEmail,
        isEmailVerified: false,
      });
    user.name = cleanName;
    user.password = password;
    await setOtp(user, otp, "verify_email");
    await user.save();
    await sendOTPEmail(cleanEmail, otp, cleanName);

    res.json({ message: "OTP sent" });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "User already exists" });
    }
    next(err);
  }
};

//
// 🔁 RESEND OTP
//
export const resendOtp = async (req, res, next) => {
  try {
    const { email, purpose } = req.body || {};

    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail) || !purpose)
      return res.status(400).json({ message: "Email and purpose required" });

    const normalizedPurpose =
      purpose === "verify-email" || purpose === "verify_email"
        ? "verify_email"
        : purpose === "login" || purpose === "login_2fa"
          ? "login_2fa"
          : null;

    if (!normalizedPurpose)
      return res.status(400).json({ message: "Invalid OTP purpose" });

    const user = await User.findOne({ email: cleanEmail });
    if (
      !user ||
      user.otp?.purpose !== normalizedPurpose ||
      (normalizedPurpose === "verify_email" && user.isEmailVerified) ||
      (normalizedPurpose === "login_2fa" &&
        (!user.isEmailVerified || !user.isActive))
    )
      return res.status(400).json({ message: "Invalid OTP request" });

    const otp = generateOTP();
    await setOtp(user, otp, normalizedPurpose);
    await user.save();
    await sendOTPEmail(cleanEmail, otp, user.name);

    return res.json({ message: "OTP sent" });
  } catch (err) {
    next(err);
  }
};

//
// ✅ VERIFY EMAIL
//
export const verifyEmail = async (req, res, next) => {
  try {
    const { email, otp } = req.body || {};
    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail) || otp === undefined)
      return res.status(400).json({ message: "Email and OTP are required" });

    const user = await User.findOne({ email: cleanEmail });
    if (!user || user.isEmailVerified)
      return res.status(400).json({ message: "Invalid OTP request" });

    const otpError = await validateOtp(user, otp, "verify_email");
    if (otpError)
      return res.status(otpError.status).json({ message: otpError.message });

    user.isEmailVerified = true;
    user.clearOTP();

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.addRefreshToken(refreshToken);
    await user.save();

    res.cookie("refreshToken", refreshToken, COOKIE_OPTIONS);

    res.status(201).json({
      accessToken,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

//
// 🔐 LOGIN STEP 1
//
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const cleanEmail = normalizeEmail(email);
    if (
      !isValidEmail(cleanEmail) ||
      typeof password !== "string" ||
      !password
    )
      return res.status(400).json({ message: "Email and password are required" });

    const user = await User.findOne({ email: cleanEmail }).select("+password");

    if (!user || !user.isActive || !(await user.comparePassword(password)))
      return res.status(401).json({ message: "Invalid credentials" });

    if (!user.isEmailVerified)
      return res.status(403).json({ message: "Verify email first" });

    const otp = generateOTP();

    await setOtp(user, otp, "login_2fa");
    await user.save();
    await sendOTPEmail(cleanEmail, otp, user.name);

    res.json({ message: "OTP sent" });
  } catch (err) {
    next(err);
  }
};

//
// 🔐 LOGIN STEP 2
//
export const verifyLogin = async (req, res, next) => {
  try {
    const { email, otp } = req.body || {};
    const cleanEmail = normalizeEmail(email);
    if (!isValidEmail(cleanEmail) || otp === undefined)
      return res.status(400).json({ message: "Email and OTP are required" });

    const user = await User.findOne({ email: cleanEmail });
    if (!user || !user.isActive || !user.isEmailVerified)
      return res.status(401).json({ message: "Invalid login request" });

    const otpError = await validateOtp(user, otp, "login_2fa");
    if (otpError)
      return res.status(otpError.status).json({ message: otpError.message });

    user.clearOTP();

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.addRefreshToken(refreshToken);
    user.lastLogin = new Date();
    await user.save();

    res.cookie("refreshToken", refreshToken, COOKIE_OPTIONS);

    res.json({
      accessToken,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

//
// 🔄 REFRESH TOKEN
//
export const refreshAccessToken = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      clearRefreshCookie(res);
      return res.status(401).json({ message: "No token" });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      clearRefreshCookie(res);
      return res.status(401).json({ message: "Invalid token" });
    }

    const user = await User.findById(decoded.sub);

    if (!user || !user.isActive || !user.isEmailVerified) {
      clearRefreshCookie(res);
      return res.status(401).json({ message: "User not found" });
    }

    const exists = user.refreshTokens.find(t => t.token === token);
    if (!exists) {
      clearRefreshCookie(res);
      return res.status(401).json({ message: "Token revoked" });
    }

    const accessToken = generateAccessToken(user._id);

    res.json({ accessToken });
  } catch (err) {
    next(err);
  }
};

//
// 🚪 LOGOUT
//
export const logout = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;
    clearRefreshCookie(res);

    if (token) {
      await User.updateOne(
        { "refreshTokens.token": token },
        { $pull: { refreshTokens: { token } } }
      );
    }

    res.json({ message: "Logged out" });
  } catch (err) {
    next(err);
  }
};



//
// 👤 GET CURRENT USER
//
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: user.toSafeObject(),
    });

  } catch (err) {
    next(err);
  }
};
