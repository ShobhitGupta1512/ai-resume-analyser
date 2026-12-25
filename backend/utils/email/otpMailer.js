/**
 * utils/email/otpMailer.js
 * AI Resume Analyser — OTP Email Sender
 */
import nodemailer from "nodemailer";
import crypto from "crypto";
import bcrypt from "bcryptjs";

let transporter = null;

/**
 * Initialize the Nodemailer Transporter
 */
function getTransporter() {
  if (transporter) return transporter;

  const user = process.env.EMAIL_USER || process.env.GMAIL_USER;
  const pass = process.env.EMAIL_PASS || process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    throw new Error(
      `Email credentials missing.\n` +
      `EMAIL_USER / GMAIL_USER: ${user ? "set ✅" : "MISSING ❌"}\n` +
      `EMAIL_PASS / GMAIL_APP_PASSWORD: ${pass ? "set ✅" : "MISSING ❌"}`
    );
  }

  // Using Port 587 (TLS) for best compatibility
  transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false, 
    auth: {
      user,
      pass
    },
  });

  transporter.verify((error) => {
    if (error) {
      console.error("❌ SMTP connection failed:", error.message);
    } else {
      console.log("✅ Gmail SMTP ready");
    }
  });

  return transporter;
}

/**
 * Generate a 6-digit numeric OTP
 */
export function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

/**
 * Core Email Sending Function
 */
export async function sendOTPEmail(to, otp, name = "User", purpose = "verification") {
  const mailer = getTransporter();

  const isPasswordReset = purpose === "password_reset";
  const safeName = String(name).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

  try {
    const info = await mailer.sendMail({
      from: `"AI Resume Analyser" <${process.env.EMAIL_USER || process.env.GMAIL_USER}>`,
      to,
      subject: isPasswordReset
        ? "Your Password Reset Code — AI Resume Analyser"
        : "Your Verification Code — AI Resume Analyser",
      html: buildEmailTemplate({
        title: isPasswordReset ? "Password Reset" : "Security Verification",
        heading: `Hi ${safeName}! 👋`,
        body: isPasswordReset
          ? "Use the code below to reset your password. It expires in <strong>10 minutes</strong>."
          : "Use the OTP below to verify your identity. It expires in <strong>10 minutes</strong>.",
        otp,
        note: isPasswordReset
          ? "If you didn't request a password reset, you can safely ignore this email."
          : "If you didn't request this code, you can safely ignore this email."
      })
    });

    console.log("📨 Email sent successfully:", info.messageId);
    return info;
  } catch (error) {
    console.error("❌ Nodemailer Error:", error.message);
    throw new Error("Failed to send email. Please check SMTP settings.");
  }
}

// ── ALIASES (These prevent the "missing export" crash) ──────────────────────
// This makes the old names work by pointing them to the new function
export const sendVerifyEmail = sendOTPEmail;
export const sendLoginOTP = sendOTPEmail;

/**
 * Hashing utilities for OTP
 */
export async function hashOTP(otp) {
  return bcrypt.hash(otp, 10);
}

export async function verifyOTP(plain, hashed) {
  return bcrypt.compare(plain, hashed);
}

// ── Email Template Builder ────────────────────────────────────────────────────
function buildEmailTemplate({ title, heading, body, otp, note }) {
  return `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"><title>${title}</title></head>
  <body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;">
      <tr><td align="center">
        <table width="520" cellpadding="0" cellspacing="0" 
          style="background:#fff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;">
          <tr>
            <td style="background:#6366f1;padding:28px 40px;">
              <p style="margin:0;color:#fff;font-size:20px;font-weight:700;">🧠 AI Resume Analyser</p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 40px 28px;">
              <h2 style="margin:0 0 12px;font-size:22px;color:#111827;">${heading}</h2>
              <p style="margin:0 0 28px;font-size:15px;color:#6b7280;line-height:1.6;">${body}</p>
              <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;
                          padding:24px;text-align:center;margin-bottom:28px;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:600;color:#6b7280;
                           letter-spacing:1.5px;text-transform:uppercase;">Your One-Time Password</p>
                <p style="margin:0;font-size:42px;font-weight:800;letter-spacing:12px;
                           color:#6366f1;font-family:'Courier New',monospace;">${otp}</p>
                <p style="margin:8px 0 0;font-size:12px;color:#9ca3af;">Valid for 10 minutes · Do not share this code</p>
              </div>
              <p style="margin:0;font-size:13px;color:#9ca3af;border-top:1px solid #f3f4f6;
                         padding-top:20px;line-height:1.6;">${note}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 40px;background:#f9fafb;border-top:1px solid #f3f4f6;">
              <p style="margin:0;font-size:12px;color:#d1d5db;text-align:center;">
                © ${new Date().getFullYear()} AI Resume Analyser · Built with ❤️Shobhit Gupta
              </p>
            </td>
          </tr>
        </table>
      </td></tr>
    </table>
  </body>
  </html>`;
}