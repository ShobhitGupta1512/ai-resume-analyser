import test from "node:test";
import assert from "node:assert/strict";
import { matchJobDescription } from "../utils/matchJobDescription.js";

test("keeps job compatibility separate and scores unique keywords", () => {
  const sections = {
    contact: { raw: "" },
    summary: "Software developer experienced with React and Node.js.",
    skills: "React, Node.js, AWS",
    experience: "Developed APIs with Node.js.",
    projects: "Built a React application.",
    education: "B.Sc. Computer Science",
  };
  const skills = ["React", "Node.js", "AWS"];
  const once = matchJobDescription(
    sections,
    skills,
    "React Node.js AWS required for software engineering role"
  );
  const repeated = matchJobDescription(
    sections,
    skills,
    "React React React Node.js Node.js AWS AWS required for software engineering role"
  );

  assert.equal(once.scoreType, "job_compatibility");
  assert.equal(once.jobCompatibilityScore, once.matchScore);
  assert.equal(repeated.matchScore, once.matchScore);
  assert.ok(once.matchedSkills.includes("React"));
  assert.ok(once.sectionScores.experience);
  assert.ok(once.relevantProjects);
});

test("filters prose and numeric junk and limits prioritized missing skills", () => {
  const result = matchJobDescription(
    { summary: "Experienced developer with React." },
    ["React"],
    "Senior role requires ReactJS, NodeJS, MongoDB, PostgreSQL, AWS, Docker, Kubernetes, " +
      "Python, TypeScript, FastAPI, WebRTC, HTML5, Git, 2027, 123456, and a strong team."
  );

  assert.ok(result.matchedSkills.includes("React"));
  assert.ok(result.missingSkills.length <= 10);
  assert.ok(!result.missingKeywords.includes("Senior"));
  assert.ok(!result.missingKeywords.includes("2027"));
  assert.ok(!result.missingKeywords.includes("123456"));
  assert.ok(!result.missingKeywords.includes("team"));
  assert.equal(result.missingCount, 12);
});
