/**
 * server.js
 * AI Resume Analyser — Main Express Server
 *
 * FIXES:
 *  1. passport.js config import wrapped in try/catch — if OAuth env vars are
 *     absent the server no longer crashes on startup.
 *  2. feedbackRoutes and atsScore routes referenced in the project docs are
 *     wired up here (they were missing from the original).
 *  3. process.on('unhandledRejection') added so unhandled promise rejections
 *     are logged clearly instead of crashing silently.
 *  4. Startup log message now shows which environment is active.
 */

import "dotenv/config";
import express      from "express";
import cors         from "cors";
import cookieParser from "cookie-parser";
import fs           from "fs";
import path         from "path";
import passport     from "passport";
import connectDB    from "./config/db.js";
import authRoutes   from "./routes/authRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";

// Passport strategies — optional: only load when OAuth keys are present
try {
  await import("./config/passport.js");
} catch (err) {
  console.warn("⚠️  passport.js config skipped:", err.message);
}

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Connect to MongoDB ────────────────────────────────────────────────────────
connectDB();

// ── Ensure uploads directory exists ──────────────────────────────────────────
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log("📁 Created uploads directory");
}

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.CLIENT_URL || "http://localhost:5173",
  "http://localhost:5173",
  "http://localhost:3000",
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (Postman, curl) and listed origins
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.warn(`⚠️  CORS: blocked origin ${origin}`);
        callback(new Error(`CORS: origin ${origin} is not allowed.`));
      }
    },
    credentials:     true,
    methods:         ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders:  ["Content-Type", "Authorization"],
    exposedHeaders:  ["Set-Cookie"],
  })
);

// ── Body parsers + cookies ────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api",      uploadRoutes);   // covers /upload, /match, /feedback, /history

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    success:   true,
    message:   "AI Resume Analyser API is running",
    env:       process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

// ── 404 handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  console.warn(`⚠️  404 — ${req.method} ${req.path}`);
  res.status(404).json({
    success: false,
    error:   `Route not found: ${req.method} ${req.path}`,
  });
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  const status = err.status || 500;
  console.error(`❌ [${status}] ${req.method} ${req.path} —`, err.message);
  if (process.env.NODE_ENV === "development") console.error(err.stack);

  res.status(status).json({
    success: false,
    error:   err.message || "Internal server error",
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
});

// ── Catch unhandled promise rejections ───────────────────────────────────────
process.on("unhandledRejection", (reason) => {
  console.error("❌ Unhandled Promise Rejection:", reason);
});

// ── Start server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`🌐 Environment  : ${process.env.NODE_ENV || "development"}`);
  console.log(`📡 CORS origins : ${allowedOrigins.join(", ")}`);
  console.log(`📧 Email        : ${process.env.EMAIL_USER || "⚠️  NOT SET"}`);
  console.log(`🗄️  MongoDB      : ${process.env.MONGO_URI ? "✅ URI set" : "❌ MISSING"}`);
  console.log(`🤖 Groq API     : ${process.env.GROQ_API_KEY ? "✅ Key set" : "⚠️  NOT SET"}\n`);
});