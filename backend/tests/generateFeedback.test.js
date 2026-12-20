import test from "node:test";
import assert from "node:assert/strict";
import { generateFeedback } from "../utils/generateFeedback.js";

test("rule-based feedback uses supplied gaps without inventing candidate claims", async () => {
  const savedKey = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;

  try {
    const feedback = await generateFeedback({
      sections: {
        summary: "Software developer.",
        skills: "JavaScript",
        projects: "Built a small application.",
        experience: null,
        certifications: null,
      },
      atsScore: {
        totalScore: 35,
        label: "Needs Improvement",
        categories: {
          summary: { score: 3 },
          experience: { score: 0 },
          projects: {
            score: 4,
            breakdown: [{ label: "Measurable outcomes", score: 0 }],
          },
        },
      },
      matchResult: { missingSkills: ["Kubernetes"], missingKeywords: ["Kubernetes"] },
      sectionDetection: {
        experience: { status: "needs_review" },
      },
    });

    assert.equal(feedback.source, "rule-based");
    assert.ok(feedback.improvements.some((item) =>
      item.section === "Experience" && item.issue.includes("could not be classified")
    ));
    assert.ok(feedback.improvements.some((item) =>
      item.section === "Job requirements" &&
      item.suggestion.includes("If you genuinely have these skills")
    ));
    assert.ok(!JSON.stringify(feedback).includes("AWS Cloud Practitioner"));
    assert.ok(!JSON.stringify(feedback).includes("served 500+ users"));
  } finally {
    if (savedKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = savedKey;
  }
});
