/**
 * cleanResumeText.js
 *
 * Normalize extracted PDF text without rewriting words or changing casing.
 */

export const cleanResumeText = (text) => {
  if (typeof text !== "string") {
    throw new TypeError("cleanResumeText: input must be a string.");
  }

  return text
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF\u00AD]/g, "")
    .replace(/([a-z])-\n(?=[a-z])/g, "$1")
    .replace(/[\u2022\u2023\u25E6\u2043\u2219\u25AA\u25CF]/g, "•")
    .replace(/^•(?=\S)/gm, "• ")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/^[ \t]*[•*-][ \t]*$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
};


/**
 * AI-powered cleaner — fixes merged words using Claude API.
 * Use this in your route for best results.
 *
 * @param {string} text - pre-cleaned text from cleanResumeText()
 * @returns {Promise<string>} - fully cleaned, readable resume text
 */
export const cleanResumeTextWithAI = async (text) => {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001", // fast + cheap for this task
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: `You are a resume text cleaner. The text below was extracted from a PDF and has merged words (e.g. "Builtafull-stack" should be "Built a full-stack", "fromuserprompts" should be "from user prompts").

Fix ONLY merged words — do not rephrase, rewrite, or add any content. Keep all names, technologies, company names, and proper nouns exactly as they are. Keep all section headers exactly as they are. Return only the cleaned text, nothing else.

Text to clean:
${text}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Claude API error: ${err}`);
  }

  const data = await response.json();
  return data.content?.[0]?.text?.trim() ?? text;
};