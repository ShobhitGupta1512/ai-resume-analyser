/**
 * utils/generateFeedback.js
 * AI Resume Analyser — AI-Powered Feedback Generator
 * Uses Groq API (LLaMA 3.1) — Final Correct Version
 *
 * Setup:
 *   1. Go to https://console.groq.com
 *   2. Create free account → API Keys → Create Key
 *   3. Add to .env: GROQ_API_KEY=your_key_here
 */

const GROQ_API_URL     = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL       = "llama-3.1-8b-instant";
const MAX_TOKENS       = 1500;
const MAX_PROMPT_CHARS = 5000;
const MAX_RETRIES      = 3;
const RETRY_DELAY_MS   = 1000;

const REQUIRED_FIELDS = [
  "overallFeedback",
  "strengths",
  "improvements",
  "missingKeywords",
  "rewrittenSummary",
  "quickWins",
];

// ─── Input Validator ───────────────────────────────────────────────────────────

function validateInput(sections, atsScore) {
  if (!sections || typeof sections !== "object") {
    throw new Error("generateFeedback: 'sections' must be a non-null object.");
  }
  if (
    !sections.summary &&
    !sections.skills &&
    !sections.projects &&
    !sections.experience
  ) {
    throw new Error(
      "generateFeedback: sections must have at least one of: summary, skills, projects, experience."
    );
  }
  if (atsScore && typeof atsScore.totalScore !== "number") {
    throw new Error("generateFeedback: atsScore.totalScore must be a number.");
  }
}

// ─── Prompt Builder ────────────────────────────────────────────────────────────

function buildPrompt({ sections, atsScore, matchResult, jobDescription, sectionDetection }) {
  const name = sections.contact?.name || "the candidate";

  let prompt = `You are an expert resume coach and ATS specialist. Analyse this resume for ${name} and give highly specific actionable feedback.

ATS SCORE: ${atsScore?.totalScore ?? "N/A"}/100 (${atsScore?.label ?? ""})

RESUME SECTIONS:
`;

  prompt += `
RECOMMENDATION RULES:
- Use only evidence present in the resume and the supplied analysis.
- Never invent or imply skills, experience, credentials, achievements, metrics, or results.
- If a relevant skill is absent, suggest adding it only if the candidate genuinely has that skill.
- When a section has low-confidence detection, ask the candidate to verify it instead of claiming it is missing.
- Make each recommendation specific to an observed gap; do not suggest unrelated credentials.
`;

  const addSection = (label, text, maxChars = 600) => {
    if (!text || typeof text !== "string") return;
    const truncated = text.length > maxChars ? text.slice(0, maxChars) + "..." : text;
    prompt += `\n[${label}]\n${truncated}\n`;
  };

  addSection("Summary/Objective", sections.summary,    400);
  addSection("Skills",            sections.skills,     500);
  addSection("Projects",          sections.projects,   600);
  addSection("Experience",        sections.experience, 400);
  addSection("Education",         sections.education,  200);
  addSection("Achievements",      sections.awards,     200);

  if (jobDescription && jobDescription.trim().length > 20) {
    const jdTrunc = jobDescription.length > 600
      ? jobDescription.slice(0, 600) + "..."
      : jobDescription;
    prompt += `\nJOB DESCRIPTION:\n${jdTrunc}\n`;
  }

  if (matchResult) {
    const matched = matchResult.matchedSkills?.slice(0, 10).join(", ") || "none";
    const missing = matchResult.missingSkills?.slice(0, 10).join(", ") || "none";
    prompt += `\nJOB MATCH: ${matchResult.matchScore}/100 (${matchResult.matchLabel})\nMatched: ${matched}\nMissing: ${missing}\n`;
  }

  if (sectionDetection) {
    const uncertain = Object.entries(sectionDetection)
      .filter(([, detection]) => detection?.status === "needs_review")
      .map(([section]) => section);
    if (uncertain.length) {
      prompt += `\nSECTIONS TO VERIFY: ${uncertain.join(", ")}\n`;
    }
  }

  const scoreReasons = Object.entries(atsScore?.categories || {})
    .map(([category, result]) => `${category}: ${(result.reasons || []).join(" ")}`)
    .filter((line) => !line.endsWith(": "))
    .join("\n");
  if (scoreReasons) prompt += `\nSCORE EVIDENCE:\n${scoreReasons}\n`;

  if (prompt.length > MAX_PROMPT_CHARS) {
    prompt = prompt.slice(0, MAX_PROMPT_CHARS) + "\n[truncated]\n";
  }

  prompt += `
Return ONLY this JSON object, no markdown, no extra text:
{
  "overallFeedback": "2-3 sentence assessment specific to this candidate",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "improvements": [
    {
      "section": "section name",
      "issue": "specific problem found",
      "suggestion": "exact actionable fix",
      "priority": "high | medium | low"
    }
  ],
  "missingKeywords": ["keyword1", "keyword2"],
  "rewrittenSummary": "stronger ATS-friendly rewrite of their summary",
  "quickWins": ["quick tip 1", "quick tip 2", "quick tip 3"]
}`;

  return prompt;
}

// ─── Response Validator ────────────────────────────────────────────────────────

function validateResponse(parsed) {
  for (const field of REQUIRED_FIELDS) {
    if (!(field in parsed)) {
      throw new Error(`AI response missing required field: "${field}"`);
    }
  }
  if (!Array.isArray(parsed.strengths))    throw new Error("'strengths' must be an array.");
  if (!Array.isArray(parsed.improvements)) throw new Error("'improvements' must be an array.");
  if (!Array.isArray(parsed.quickWins))    throw new Error("'quickWins' must be an array.");
  if (!Array.isArray(parsed.missingKeywords)) throw new Error("'missingKeywords' must be an array.");
}

// ─── Sleep helper ──────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ─── Groq API Caller ───────────────────────────────────────────────────────────

async function callGroqAPI(prompt, attempt = 1) {
  console.log(`Calling Groq API... (attempt ${attempt})`);

  let response;

  try {
    response = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        "Content-Type":  "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model:       GROQ_MODEL,
        max_tokens:  MAX_TOKENS,
        temperature: 0.3,
        messages: [
          {
            role:    "system",
            content: "You are an expert resume coach. Never invent or imply candidate facts. Recommend a missing skill only conditionally, if the candidate genuinely has it. Always respond with valid JSON only and no markdown.",
          },
          {
            role:    "user",
            content: prompt,
          },
        ],
      }),
    });
  } catch (networkErr) {
    console.error("Groq network error:", networkErr.message);
    if (attempt < MAX_RETRIES) {
      await sleep(RETRY_DELAY_MS * attempt);
      return callGroqAPI(prompt, attempt + 1);
    }
    throw new Error(`Groq API unreachable: ${networkErr.message}`);
  }

  console.log(`Groq response status: ${response.status}`);

  if (response.status === 401) {
    throw new Error("Invalid GROQ_API_KEY — check your .env file.");
  }

  if (response.status === 429) {
    if (attempt < MAX_RETRIES) {
      const retryAfter = parseInt(response.headers.get("retry-after") || "5", 10);
      console.warn(`Groq rate limited. Waiting ${retryAfter}s...`);
      await sleep(retryAfter * 1000);
      return callGroqAPI(prompt, attempt + 1);
    }
    throw new Error("Groq rate limit exceeded.");
  }

  if (response.status >= 500) {
    if (attempt < MAX_RETRIES) {
      await sleep(RETRY_DELAY_MS * attempt * 2);
      return callGroqAPI(prompt, attempt + 1);
    }
    throw new Error(`Groq server error ${response.status}`);
  }

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Groq error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  const raw  = data.choices?.[0]?.message?.content || "";

  console.log("Groq raw response received ✅");

  if (!raw.trim()) {
    throw new Error("Groq returned an empty response.");
  }

  const cleaned = raw
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/gi, "")
    .trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch {
        console.error("Unparseable Groq response:", raw.slice(0, 500));
        throw new Error("Could not parse Groq JSON response.");
      }
    } else {
      console.error("No JSON in Groq response:", raw.slice(0, 500));
      throw new Error("No JSON found in Groq response.");
    }
  }

  validateResponse(parsed);
  console.log("Groq feedback generated successfully ✅");
  return parsed;
}

// ─── Rule-based Fallback ───────────────────────────────────────────────────────

function generateRuleBasedFeedback(sections, atsScore, matchResult, sectionDetection = {}) {
  const strengths    = [];
  const improvements = [];
  const quickWins    = [];
  const categories = atsScore?.categories || {};
  const score = (key) => categories[key]?.score ?? 0;
  const status = (key) => sectionDetection[key]?.status;
  const addImprovement = (section, issue, suggestion, priority = "medium") => {
    improvements.push({ section, issue, suggestion, priority });
  };

  if (sections.projects)          strengths.push("Project content was extracted for review.");
  if (sections.skills)            strengths.push("A skills section was extracted.");
  if (sections.contact?.github)   strengths.push("A GitHub profile was extracted.");
  if (sections.contact?.linkedin) strengths.push("A LinkedIn profile was extracted.");
  if (sections.awards)            strengths.push("Achievement content was extracted for review.");
  if (sections.education)         strengths.push("Education content was extracted for review.");

  if (!sections.experience) {
    addImprovement(
      "Experience",
      status("experience") === "needs_review"
        ? "Experience content could not be classified confidently."
        : "No experience content was extracted.",
      "Check whether your work, internship, freelance, or volunteer experience was parsed. Include it only if it reflects work you actually completed.",
      "high"
    );
  } else if (score("experience") < 8) {
    addImprovement(
      "Experience",
      "Extracted experience lacks detail in one or more scored areas.",
      "Clarify your own contribution, technologies, and verifiable outcomes for the work shown.",
      "high"
    );
  }

  const summaryWords = sections.summary?.split(/\s+/).length || 0;
  if (!sections.summary) {
    addImprovement(
      "Summary",
      status("summary") === "needs_review"
        ? "Summary content could not be classified confidently."
        : "No summary content was extracted.",
      "Verify the summary section was parsed. If it is absent, add a concise profile using only your actual role, strengths, and experience.",
      "high"
    );
  } else if (score("summary") < 6) {
    addImprovement(
      "Summary",
      `${summaryWords} words were extracted and the summary score is ${score("summary")}/10.`,
      "Clarify your target role and strongest verified qualifications; include outcomes only when you can support them.",
      "high"
    );
  }

  const experienceMetrics = categories.experience?.breakdown
    ?.find((check) => check.label === "Measurable outcomes");
  const projectMetrics = categories.projects?.breakdown
    ?.find((check) => check.label === "Measurable outcomes");
  if (
    (sections.experience && experienceMetrics?.score === 0) ||
    (sections.projects && projectMetrics?.score === 0)
  ) {
    addImprovement(
      "Experience and projects",
      "No measurable outcomes were detected in the extracted descriptions.",
      "Where you have reliable evidence, include the scale or result of your work. Do not estimate or invent metrics."
    );
  }

  const missingSkills = matchResult?.missingSkills?.slice(0, 10) || [];
  if (missingSkills.length) {
    addImprovement(
      "Job requirements",
      `The resume did not show evidence for: ${missingSkills.join(", ")}.`,
      "If you genuinely have these skills, make the relevant evidence explicit. Do not add a skill solely to match the job description.",
      "high"
    );
  }

  if (sections.projects && score("projects") < 8) {
    addImprovement(
      "Projects",
      "Project descriptions are missing detail in one or more scored areas.",
      "Clarify the problem, your contribution, and technologies used; report outcomes only when verifiable."
    );
  }

  quickWins.push(...improvements.slice(0, 3).map((item) => item.suggestion));

  return {
    overallFeedback: `Your resume scores ${atsScore?.totalScore ?? "N/A"}/100 (${atsScore?.label ?? ""}). ${
      atsScore?.totalScore >= 70
        ? "Use the evidence-based recommendations below to improve the areas that scored lower."
        : "Review the specific gaps below and make changes only when they reflect your actual qualifications."
    }`,
    strengths:        strengths.slice(0, 4),
    improvements,
    missingKeywords:  missingSkills,
    rewrittenSummary: null,
    quickWins: quickWins.slice(0, 3),
  };
}

// ─── Main Export ───────────────────────────────────────────────────────────────

export async function generateFeedback({
  sections,
  atsScore       = null,
  matchResult    = null,
  jobDescription = null,
  sectionDetection = {},
}) {
  console.log("GROQ KEY:", process.env.GROQ_API_KEY ? "✅ Found" : "❌ Missing");

  validateInput(sections, atsScore);

  if (!process.env.GROQ_API_KEY) {
    console.warn("GROQ_API_KEY not set — using rule-based feedback.");
    return {
      ...generateRuleBasedFeedback(sections, atsScore, matchResult, sectionDetection),
      source: "rule-based",
    };
  }

  try {
    const prompt   = buildPrompt({ sections, atsScore, matchResult, jobDescription, sectionDetection });
    const feedback = await callGroqAPI(prompt);
    return { ...feedback, source: "ai-groq" };
  } catch (error) {
    console.error("Groq API failed:", error.message);
    return {
      ...generateRuleBasedFeedback(sections, atsScore, matchResult, sectionDetection),
      source: "rule-based-fallback",
      error:  error.message,
    };
  }
}