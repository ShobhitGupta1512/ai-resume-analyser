/**
 * server.js
 * AI Resume Analyser — main Express server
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
import resumeRoutes from "./routes/resumeRoutes.js";
import errorHandler, { notFound } from "./middleware/errorHandler.js";
import { apiLimiter } from "./middleware/rateLimiter.js";

const {
  PORT = 5000,
  NODE_ENV = "development",
  CLIENT_URL,
  MONGO_URI,
  RESEND_API_KEY,
  EMAIL_FROM,
  GROQ_API_KEY,
} = process.env;

const isDevelopment = NODE_ENV === "development";
const isProduction  = NODE_ENV === "production";

process.on("unhandledRejection", (reason) => {
  console.error("❌ Unhandled promise rejection:", reason);
});

// ── App setup ────────────────────────────────────────────────────────────────
const app = express();

// Uploads directory (no-op if it already exists)
fs.mkdirSync(path.join(process.cwd(), "uploads"), { recursive: true });

// ── CORS ─────────────────────────────────────────────────────────────────────
const localOrigins = ["http://localhost:5173", "http://localhost:3000"];

const allowedOrigins = new Set(
  [
    CLIENT_URL?.replace(/\/+$/, ""), // browsers send origins without a trailing slash
    ...(isProduction ? [] : localOrigins),
  ].filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header (Postman, curl) are allowed
      if (!origin || allowedOrigins.has(origin)) return callback(null, true);

      const error = new Error(`CORS: origin ${origin} is not allowed.`);
      error.status = 403;
      return callback(error);
    },
    credentials:    true,
    methods:        ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize());

// ── Routes ───────────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    success:   true,
    message:   "AI Resume Analyser API is running",
    env:       NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

app.use("/api",         apiLimiter); // health check above is not limited
app.use("/api/auth",    authRoutes);
app.use("/api",         uploadRoutes);
app.use("/api/resumes", resumeRoutes);

// ── Errors (must stay after all routes) ─────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Startup ──────────────────────────────────────────────────────────────────
async function startServer() {
  if (!MONGO_URI) throw new Error("MONGO_URI is not set.");

  // Optional OAuth strategies: the server still starts if they cannot load
  try {
    await import("./config/passport.js");
  } catch (err) {
    console.warn("⚠️  passport.js config skipped:", err.message);
  }

  // Connect before accepting requests
  await connectDB();

  const server = app.listen(PORT, (error) => {
    if (error) return; // reported by the "error" listener below

    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`🌐 Environment  : ${NODE_ENV}`);
    console.log(`📡 CORS origins : ${[...allowedOrigins].join(", ") || "⚠️  none (set CLIENT_URL)"}`);
    console.log(`📧 Resend API   : ${RESEND_API_KEY ? "✅ Key set" : "⚠️  NOT SET"}`);
    console.log(`✉️  Email sender : ${EMAIL_FROM ? "✅ Set" : "⚠️  NOT SET"}`);
    console.log(`🤖 Groq API     : ${GROQ_API_KEY ? "✅ Key set" : "⚠️  NOT SET"}\n`);
  });

  server.on("error", (error) => {
    console.error("❌ Server error:", error.message);
    process.exit(1);
  });
}

startServer().catch((error) => {
  console.error("❌ Failed to start server:", error.message);
  process.exit(1);
});