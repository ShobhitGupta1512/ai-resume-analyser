import User from "../models/User.js";
import { generateOTP, sendOTPEmail } from "../utils/email/otpMailer.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/tokens.js";

// ── In-memory OTP store ─────────────────────────
const otpCache = new Map();

// ── Cookie config ─────────────────────────
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

//
// 🚀 REGISTER
//
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "All fields required" });

    const cleanEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: cleanEmail });
    if (existing)
      return res.status(400).json({ message: "User already exists" });

    const otp = generateOTP();

    otpCache.set(cleanEmail, {
      name,
      email: cleanEmail,
      password,
      otp,
      expires: Date.now() + 10 * 60 * 1000,
      purpose: "verify_email",
    });

    await sendOTPEmail(cleanEmail, otp, name);

    res.json({ message: "OTP sent" });
  } catch (err) {
    next(err);
  }
};

//
// 🔁 RESEND OTP
//
export const resendOtp = async (req, res, next) => {
  try {
    const { email, purpose } = req.body;

    if (!email || !purpose)
      return res.status(400).json({ message: "Email and purpose required" });

    const cleanEmail = email.toLowerCase().trim();
    const normalizedPurpose =
      purpose === "verify-email" || purpose === "verify_email"
        ? "verify_email"
        : purpose === "login" || purpose === "login_2fa"
          ? "login_2fa"
          : null;

    if (!normalizedPurpose)
      return res.status(400).json({ message: "Invalid OTP purpose" });

    const data = otpCache.get(cleanEmail);
    if (!data || data.purpose !== normalizedPurpose)
      return res.status(400).json({ message: "Invalid OTP request" });

    const otp = generateOTP();
    data.otp = otp;
    data.expires = Date.now() + 10 * 60 * 1000;

    await sendOTPEmail(cleanEmail, otp, data.name);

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
    const { email, otp } = req.body;

    const cleanEmail = email.toLowerCase().trim();
    const data = otpCache.get(cleanEmail);

    if (!data || data.purpose !== "verify_email")
      return res.status(400).json({ message: "Invalid OTP request" });

    if (Date.now() > data.expires)
      return res.status(400).json({ message: "OTP expired" });

    if (String(data.otp) !== String(otp))
      return res.status(400).json({ message: "Invalid OTP" });

    const user = await User.create({
      name: data.name,
      email: data.email,
      password: data.password,
      isEmailVerified: true,
    });

    otpCache.delete(cleanEmail);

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
    const { email, password } = req.body;

    const cleanEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: cleanEmail }).select("+password");

    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ message: "Invalid credentials" });

    if (!user.isEmailVerified)
      return res.status(403).json({ message: "Verify email first" });

    const otp = generateOTP();

    otpCache.set(cleanEmail, {
      otp,
      expires: Date.now() + 10 * 60 * 1000,
      purpose: "login_2fa",
    });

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
    const { email, otp } = req.body;

    const cleanEmail = email.toLowerCase().trim();
    const data = otpCache.get(cleanEmail);

    if (!data || data.purpose !== "login_2fa")
      return res.status(400).json({ message: "Invalid OTP request" });

    if (Date.now() > data.expires)
      return res.status(400).json({ message: "OTP expired" });

    if (String(data.otp) !== String(otp))
      return res.status(400).json({ message: "Invalid OTP" });

    const user = await User.findOne({ email: cleanEmail });

    otpCache.delete(cleanEmail);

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
    if (!token) return res.status(401).json({ message: "No token" });

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      return res.status(401).json({ message: "Invalid token" });
    }

    const user = await User.findById(decoded.sub);

    if (!user)
      return res.status(401).json({ message: "User not found" });

    const exists = user.refreshTokens.find(t => t.token === token);
    if (!exists)
      return res.status(401).json({ message: "Token revoked" });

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

    if (token) {
      await User.updateOne(
        { "refreshTokens.token": token },
        { $pull: { refreshTokens: { token } } }
      );
    }

    res.clearCookie("refreshToken");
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

    if (!user) {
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
