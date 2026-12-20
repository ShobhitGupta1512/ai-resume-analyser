import assert from "node:assert/strict";
import { test } from "node:test";
import jwt from "jsonwebtoken";

process.env.JWT_ACCESS_SECRET = "test-access-secret";
process.env.JWT_SECRET = "test-refresh-secret";

const { protect } = await import("../middleware/authMiddleware.js");
const { generateAccessToken } = await import("../utils/tokens.js");

const invokeProtect = async (authorization) => {
  const req = { headers: { authorization } };
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  let nextCalled = false;

  await protect(req, res, () => {
    nextCalled = true;
  });

  return { req, res, nextCalled };
};

test("protect accepts a valid bearer token and attaches its subject", async () => {
  const token = generateAccessToken("user-123");
  const { req, res, nextCalled } = await invokeProtect(`Bearer ${token}`);

  assert.equal(nextCalled, true);
  assert.equal(req.user.id, "user-123");
  assert.equal(res.statusCode, null);
});

test("protect reports expired bearer tokens as expired", async () => {
  const token = jwt.sign(
    { sub: "user-123" },
    process.env.JWT_ACCESS_SECRET,
    {
      algorithm: "HS256",
      issuer: "ai-resume-analyser",
      audience: "user",
      expiresIn: -1,
    }
  );
  const { res, nextCalled } = await invokeProtect(`Bearer ${token}`);

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Access token expired");
});

test("protect rejects malformed bearer authorization headers", async () => {
  const { res, nextCalled } = await invokeProtect("Bearer token extra");

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "No access token provided");
});
