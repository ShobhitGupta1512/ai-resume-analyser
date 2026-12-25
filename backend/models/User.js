
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// ── Resume History ─────────────────────────
const resumeHistorySchema = new mongoose.Schema({
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
  fileName: String,
  atsScore: Number,
  grade: String,
  sections: mongoose.Schema.Types.Mixed,
  sectionDetection: mongoose.Schema.Types.Mixed,
  skills: mongoose.Schema.Types.Mixed,
  matchResult: mongoose.Schema.Types.Mixed,
  feedback: mongoose.Schema.Types.Mixed,
});

// ── User Schema ─────────────────────────
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    avatar: {
      type: String,
      default: "",
    },

    password: {
      type: String,
      default: null,
      select: false,
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    otp: {
      code: String,
      expiresAt: Date,
      sentAt: Date,
      purpose: {
        type: String,
        enum: ["verify_email", "login_2fa", "password_reset", null],
        default: null,
      },
      attempts: {
        type: Number,
        default: 0,
      },
    },

    passwordResetTokenHash: {
      type: String,
      select: false,
    },

    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },

    passwordResetOtpSentAt: {
      type: Date,
      select: false,
    },

    refreshTokens: {
      type: [
        {
          token: String,
          createdAt: {
            type: Date,
            default: Date.now,
          },
          userAgent: String,
          ip: String,
        },
      ],
      default: [],
    },

    resumeHistory: {
      type: [resumeHistorySchema],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    lastLogin: Date,
  },
  {
    timestamps: true,
  }
);

// ── PASSWORD HASHING ───────────────────────
userSchema.statics.hashPassword = async function (password) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

userSchema.pre("save", async function () {
  // Hash only when password is modified
  if (!this.isModified("password")) return;

  // Skip only empty or null passwords.
  if (!this.password) return;

  // Prevent double hashing
  if (this.password.startsWith("$2")) return;

  this.password = await this.constructor.hashPassword(this.password);
});

// ── LIMIT REFRESH TOKENS ───────────────────
userSchema.pre("save", async function () {
  if (!this.refreshTokens) {
    this.refreshTokens = [];
  }

  // Keep only the latest 5 refresh tokens
  if (this.refreshTokens.length > 5) {
    this.refreshTokens = this.refreshTokens.slice(-5);
  }
});

// ── PASSWORD METHODS ───────────────────────
userSchema.methods.comparePassword = async function (plainPassword) {
  if (!this.password) return false;

  return bcrypt.compare(plainPassword, this.password);
};

// ── SAFE USER OBJECT ───────────────────────
userSchema.methods.toSafeObject = function () {
  const obj = this.toObject({
    versionKey: false,
  });

  delete obj.password;
  delete obj.otp;
  delete obj.refreshTokens;

  obj.id = obj._id.toString();

  return obj;
};

// ── OTP METHODS ────────────────────────────
userSchema.methods.setOTP = function (code, purpose) {
  this.otp = {
    code,
    purpose,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    attempts: 0,
  };
};

userSchema.methods.verifyOTP = function (code) {
  if (!this.otp || !this.otp.code) return false;

  if (!this.otp.expiresAt || this.otp.expiresAt < new Date()) {
    return false;
  }

  // Brute-force protection
  if (this.otp.attempts >= 5) return false;

  this.otp.attempts += 1;

  return this.otp.code === code;
};

userSchema.methods.clearOTP = function () {
  this.otp = {
    code: null,
    expiresAt: null,
    sentAt: null,
    purpose: null,
    attempts: 0,
  };
};

// ── REFRESH TOKEN METHODS ──────────────────
userSchema.methods.addRefreshToken = function (token, meta = {}) {
  if (!this.refreshTokens) {
    this.refreshTokens = [];
  }

  this.refreshTokens.push({
    token,
    userAgent: meta.userAgent || "",
    ip: meta.ip || "",
  });
};

userSchema.methods.removeRefreshToken = function (token) {
  this.refreshTokens = this.refreshTokens.filter(
    (item) => item.token !== token
  );
};

// ── RESUME HISTORY METHODS ─────────────────
userSchema.methods.addResumeEntry = function (data) {
  this.resumeHistory.unshift(data);

  // Keep only the latest 20 entries
  if (this.resumeHistory.length > 20) {
    this.resumeHistory = this.resumeHistory.slice(0, 20);
  }
};

userSchema.virtual("resumes", {
  ref: "Resume",
  localField: "_id",
  foreignField: "userId",
});

// ── EXPORT MODEL ───────────────────────────
const User = mongoose.model("User", userSchema);

export default User;
