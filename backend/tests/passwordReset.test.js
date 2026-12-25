import assert from "node:assert/strict";
import { test } from "node:test";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

test("password reset uses the existing bcrypt password hashing", async () => {
  const password = "new-secure-password";
  const hash = await User.hashPassword(password);

  assert.notEqual(hash, password);
  assert.equal(await bcrypt.compare(password, hash), true);
  assert.equal(await bcrypt.compare("different-password", hash), false);
});

test("user model accepts password reset OTPs and clears all OTP state", async () => {
  const user = new User({
    name: "Test User",
    email: "test@example.com",
    otp: {
      code: "hashed-code",
      expiresAt: new Date(Date.now() + 60_000),
      sentAt: new Date(),
      purpose: "password_reset",
      attempts: 2,
    },
  });

  await user.validate();
  user.clearOTP();

  assert.equal(user.otp.code, null);
  assert.equal(user.otp.expiresAt, null);
  assert.equal(user.otp.sentAt, null);
  assert.equal(user.otp.purpose, null);
  assert.equal(user.otp.attempts, 0);
});
