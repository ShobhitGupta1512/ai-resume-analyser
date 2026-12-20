import test from "node:test";
import assert from "node:assert/strict";
import { scoreResume } from "../utils/scoreResume.js";

test("scores a general resume on configurable dimensions totaling 100", () => {
  const sections = {
    contact: {
      name: "Jordan Lee",
      email: "jordan@example.com",
      phone: "+1 555 123 4567",
      linkedin: "https://linkedin.com/in/jordan",
      github: null,
      portfolio: "https://jordan.example.com",
      raw: "Jordan Lee jordan@example.com +1 555 123 4567",
    },
    summary: "Experienced software developer focused on building secure services for product teams.",
    education: "B.Sc. Computer Science, State University, 2017-2021",
    skills: "JavaScript, React, Node.js, MongoDB, AWS",
    experience: "- Developed an API serving 5,000 users and reduced latency by 30%.",
    projects: "- Built a React platform used by 200 students.",
    certifications: "AWS Certified Solutions Architect, Amazon, 2023",
    awards: "First place at a university hackathon, 2022",
    additional: null,
    languages: null,
  };
  const skills = {
    all: ["JavaScript", "React", "Node.js", "MongoDB", "AWS"],
    grouped: { languages: {}, frameworks: {}, databases: {}, cloud: {} },
  };

  const report = scoreResume(sections, skills, Object.values(sections).filter(Boolean).join("\n"));
  const categoryMax = Object.values(report.categories).reduce((sum, item) => sum + item.max, 0);

  assert.equal(report.scoreType, "general_resume_quality");
  assert.equal(report.maxScore, 100);
  assert.equal(report.generalScore, report.totalScore);
  assert.equal(categoryMax, 100);
  assert.ok(report.totalScore >= 0 && report.totalScore <= 100);
  for (const category of Object.values(report.categories)) {
    assert.ok(category.score >= 0 && category.score <= category.max);
  }
});

test("does not award full section-quality scores for presence alone", () => {
  const sparse = {
    contact: { raw: "Jordan Lee", name: "Jordan Lee" },
    summary: "Software developer.",
    education: "University.",
    skills: "JavaScript",
    experience: "Worked on tasks.",
    projects: "Built a project.",
    certifications: "Certificate.",
    awards: "Award.",
  };

  const report = scoreResume(sparse, { all: ["JavaScript"], grouped: { languages: {} } }, Object.values(sparse).join("\n"));

  assert.ok(report.totalScore < 100);
  assert.ok(report.categories.experience.score < report.categories.experience.max);
  assert.ok(report.categories.projects.score < report.categories.projects.max);
});

test("returns deterministic scores and reasons for every weighted dimension", () => {
  const sections = {
    contact: { name: "Jordan Lee", email: "jordan@example.com", raw: "Jordan Lee jordan@example.com" },
    summary: "Software developer focused on secure services.",
    education: "B.Sc. Computer Science, Sample University, 2022",
    skills: "JavaScript, React, Node.js",
    experience: "- Developed a Node.js service for 400 users.",
    projects: "- Built a React application.",
    certifications: "Certificate in cloud fundamentals, 2023",
    awards: null,
    additional: null,
    languages: null,
  };
  const detection = {
    summary: { originalHeading: "Career Objective" },
    education: { originalHeading: "Academic Background" },
  };
  const rawText = [
    "Career Objective",
    sections.summary,
    "Academic Background",
    sections.education,
    "Technical Skills",
    sections.skills,
    "Professional Experience",
    sections.experience,
    "Projects",
    sections.projects,
  ].join("\n");
  const first = scoreResume(sections, { all: ["JavaScript", "React", "Node.js"], grouped: { languages: {}, frameworks: {} } }, rawText, detection);
  const second = scoreResume(sections, { all: ["JavaScript", "React", "Node.js"], grouped: { languages: {}, frameworks: {} } }, rawText, detection);

  assert.deepEqual(first, second);
  assert.equal(Object.keys(first.categories).length, 8);
  assert.ok(Object.values(first.categories).every((category) => category.reasons.length > 0));
  assert.equal(first.categories.formatting.score, scoreResume(
    sections,
    { all: ["JavaScript", "React", "Node.js"], grouped: { languages: {}, frameworks: {} } },
    rawText.replace("Career Objective", "SUMMARY").replace("Academic Background", "QUALIFICATIONS"),
    { summary: { originalHeading: "SUMMARY" }, education: { originalHeading: "QUALIFICATIONS" } }
  ).categories.formatting.score);
});
