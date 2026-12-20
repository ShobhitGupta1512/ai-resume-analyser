import test from "node:test";
import assert from "node:assert/strict";
import { cleanResumeText } from "../utils/cleanResumeText.js";

test("normalizes extracted text without splitting technology names", () => {
  const rawText = "FastAPI JavaScript GitHub WebRTC HTML5\nMa-\nnagement\n";
  const normText = cleanResumeText(rawText);

  assert.equal(rawText, "FastAPI JavaScript GitHub WebRTC HTML5\nMa-\nnagement\n");
  for (const term of ["FastAPI", "JavaScript", "GitHub", "WebRTC", "HTML5", "Management"]) {
    assert.ok(normText.includes(term), `${term} should remain intact`);
  }
  assert.ok(!normText.includes("Java Script"));
  assert.ok(!normText.includes("HTML 5"));
});

test("normalizes ligatures, invisible characters, bullets, and spacing", () => {
  const normText = cleanResumeText("  Deﬁned\u200B APIs  \r\n\u2022Built tools\r\n\r\n\r\n");

  assert.equal(normText, "Defined APIs\n• Built tools");
});
