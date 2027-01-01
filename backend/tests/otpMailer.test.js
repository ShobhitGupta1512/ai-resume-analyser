import assert from "node:assert/strict";
import { test } from "node:test";
import { sendOTPEmail } from "../utils/email/otpMailer.js";

test("sendOTPEmail reports missing sender configuration as a service error", async () => {
  const originalApiKey = process.env.RESEND_API_KEY;
  const originalSender = process.env.EMAIL_FROM;
  process.env.RESEND_API_KEY = "re_test";
  delete process.env.EMAIL_FROM;

  try {
    await assert.rejects(
      sendOTPEmail("person@example.com", "123456"),
      (error) => {
        assert.equal(error.status, 503);
        assert.match(error.message, /EMAIL_FROM/);
        return true;
      }
    );
  } finally {
    if (originalApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalApiKey;

    if (originalSender === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = originalSender;
  }
});
