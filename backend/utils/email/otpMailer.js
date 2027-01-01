
/**
 * utils/email/otpMailer.js
 * AI Resume Analyser — Resend OTP Email Sender
 *
 * Uses HTTPS API instead of SMTP.
 * Compatible with Render deployment.
 */

import { Resend } from "resend";
import crypto from "crypto";
import bcrypt from "bcryptjs";

let resendClient = null;

const createEmailError = (message, status, cause) => {
  const error = new Error(message);
  error.status = status;
  if (cause) error.cause = cause;
  return error;
};

/**
 * Initialize Resend client
 */
function getResendClient() {
  if (resendClient) return resendClient;

  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is missing in environment variables.");
  }

  resendClient = new Resend(apiKey);

  return resendClient;
}

/**
 * Generate a 6-digit numeric OTP
 */
export function generateOTP() {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Core Email Sending Function
 */
export async function sendOTPEmail(
  to,
  otp,
  name = "User",
  purpose = "verification"
) {
  if (!process.env.RESEND_API_KEY) {
    throw createEmailError(
      "Email delivery is not configured. Set RESEND_API_KEY.",
      503
    );
  }

  if (!process.env.EMAIL_FROM) {
    throw createEmailError(
      "Email delivery is not configured. Set EMAIL_FROM to a verified sender.",
      503
    );
  }

  if (!to || !otp) {
    throw createEmailError("Recipient email and OTP are required.", 400);
  }

  try {
    const resend = getResendClient();
    const sender = process.env.EMAIL_FROM;

    const isPasswordReset = purpose === "password_reset";

    const safeName = String(name).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);

    const emailContent = buildEmailTemplate({
      title: isPasswordReset
        ? "Password Reset"
        : "Email Verification",

      heading: `Hi ${safeName}! 👋`,

      body: isPasswordReset
        ? "Use the code below to reset your password. It expires in <strong>10 minutes</strong>."
        : "Use the OTP below to verify your identity. It expires in <strong>10 minutes</strong>.",

      otp,

      note: isPasswordReset
        ? "If you didn't request a password reset, you can safely ignore this email."
        : "If you didn't request this code, you can safely ignore this email."
    });

    const { data, error } = await resend.emails.send({
      from: sender,
      to: [to],
      subject: isPasswordReset
        ? "Your Password Reset Code — AI Resume Analyser"
        : "Your Verification Code — AI Resume Analyser",
      html: emailContent
    });

    if (error) {
      console.error("❌ Resend API Error:", error);
      const providerMessage =
        typeof error.message === "string" ? error.message.trim().slice(0, 240) : "";
      throw createEmailError(
        providerMessage
          ? `Email provider rejected the message: ${providerMessage}`
          : "Email provider rejected the message. Check EMAIL_FROM and verify the sender in Resend.",
        502,
        error
      );
    }

    console.log("✅ Email sent successfully:", data?.id);

    return data;

  } catch (error) {
    console.error("❌ Email Sending Error:", error.message);
    if (error.status) throw error;
    throw createEmailError("Email provider is temporarily unavailable.", 502, error);
  }
}

/**
 * Backward-compatible aliases
 * Existing authentication imports remain functional.
 */
export const sendVerifyEmail = sendOTPEmail;
export const sendLoginOTP = sendOTPEmail;

/**
 * OTP Hashing Utilities
 */
export async function hashOTP(otp) {
  return bcrypt.hash(otp, 10);
}

export async function verifyOTP(plain, hashed) {
  return bcrypt.compare(plain, hashed);
}

/**
 * Email Template Builder
 */
function buildEmailTemplate({
  title,
  heading,
  body,
  otp,
  note
}) {
  return `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <title>${title}</title>
  </head>

  <body style="
    margin:0;
    padding:0;
    background:#f4f4f5;
    font-family:'Segoe UI',Arial,sans-serif;
  ">

    <table width="100%" cellpadding="0" cellspacing="0"
      style="padding:40px 0;">

      <tr>
        <td align="center">

          <table width="520" cellpadding="0" cellspacing="0"
            style="
              background:#fff;
              border-radius:12px;
              border:1px solid #e5e7eb;
              overflow:hidden;
            ">

            <tr>
              <td style="
                background:#6366f1;
                padding:28px 40px;
              ">
                <p style="
                  margin:0;
                  color:#fff;
                  font-size:20px;
                  font-weight:700;
                ">
                  🧠 AI Resume Analyser
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:36px 40px 28px;">

                <h2 style="
                  margin:0 0 12px;
                  font-size:22px;
                  color:#111827;
                ">
                  ${heading}
                </h2>

                <p style="
                  margin:0 0 28px;
                  font-size:15px;
                  color:#6b7280;
                  line-height:1.6;
                ">
                  ${body}
                </p>

                <div style="
                  background:#f9fafb;
                  border:1px solid #e5e7eb;
                  border-radius:10px;
                  padding:24px;
                  text-align:center;
                  margin-bottom:28px;
                ">

                  <p style="
                    margin:0 0 8px;
                    font-size:12px;
                    font-weight:600;
                    color:#6b7280;
                    letter-spacing:1.5px;
                    text-transform:uppercase;
                  ">
                    Your One-Time Password
                  </p>

                  <p style="
                    margin:0;
                    font-size:42px;
                    font-weight:800;
                    letter-spacing:12px;
                    color:#6366f1;
                    font-family:'Courier New',monospace;
                  ">
                    ${otp}
                  </p>

                  <p style="
                    margin:8px 0 0;
                    font-size:12px;
                    color:#9ca3af;
                  ">
                    Valid for 10 minutes · Do not share this code
                  </p>

                </div>

                <p style="
                  margin:0;
                  font-size:13px;
                  color:#9ca3af;
                  border-top:1px solid #f3f4f6;
                  padding-top:20px;
                  line-height:1.6;
                ">
                  ${note}
                </p>

              </td>
            </tr>

            <tr>
              <td style="
                padding:16px 40px;
                background:#f9fafb;
                border-top:1px solid #f3f4f6;
              ">

                <p style="
                  margin:0;
                  font-size:12px;
                  color:#9ca3af;
                  text-align:center;
                ">
                  © ${new Date().getFullYear()}
                  AI Resume Analyser · Built with ❤️
                </p>

              </td>
            </tr>

          </table>

        </td>
      </tr>

    </table>

  </body>
  </html>`;
}
