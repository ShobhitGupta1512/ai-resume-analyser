import test from "node:test";
import assert from "node:assert/strict";
import { extractPdfText } from "../utils/pdfText.js";

const textItem = (x, y, value, w = 12) => ({
  x,
  y,
  w,
  R: [{ T: value }],
});

test("reconstructs lines from PDF coordinates and decodes escaped text", () => {
  const result = extractPdfText({
    Pages: [{
      Width: 100,
      Texts: [
        textItem(10, 1, "Jordan%20Lee"),
        textItem(10, 2, "jordan%40example.com"),
        textItem(10, 3, "%E2%80%A2%20Built%20an%20API"),
      ],
    }],
  });

  assert.equal(result, "Jordan Lee\njordan@example.com\n• Built an API");
});

test("reads detected two-column pages one column at a time", () => {
  const result = extractPdfText({
    Pages: [{
      Width: 100,
      Texts: [
        textItem(10, 1, "Left top"),
        textItem(10, 2, "Left middle"),
        textItem(10, 3, "Left bottom"),
        textItem(75, 1, "Right top"),
        textItem(75, 2, "Right middle"),
        textItem(75, 3, "Right bottom"),
      ],
    }],
  });

  assert.ok(result.indexOf("Left bottom") < result.indexOf("Right top"));
});

test("preserves page boundaries", () => {
  const result = extractPdfText({
    Pages: [
      { Width: 100, Texts: [textItem(10, 1, "Page one")] },
      { Width: 100, Texts: [textItem(10, 1, "Page two")] },
    ],
  });

  assert.equal(result, "Page one\n\nPage two");
});
