import test from "node:test";
import assert from "node:assert/strict";
import { extractResumeSections } from "../utils/extractSections.js";

test("maps alternative section headings to canonical sections", () => {
  const resume = [
    "Contact Information",
    "Avery Taylor",
    "avery@example.com",
    "Career Objective",
    "Software developer with experience building reliable services and measurable product improvements.",
    "Academic Background",
    "B.Tech in Computer Science, Example University, 2020-2024",
    "Technical Expertise",
    "JavaScript, React, Node.js, MongoDB, AWS",
    "Professional Experience",
    "Software Engineer at Example Corp | 2022-Present",
    "- Developed APIs serving 2,000 users.",
    "Academic Projects",
    "Built an accessibility tool using React and Node.js.",
    "Training and Certifications",
    "AWS Certified Solutions Architect, Amazon, 2023",
    "Achievements",
    "First place at the university hackathon, 2022",
    "Extracurricular Activities",
    "Volunteer mentor for a local coding program.",
    "Languages",
    "English, Spanish",
  ].join("\n");

  const { sections, sectionDetection } = extractResumeSections(resume);

  assert.match(sections.summary, /Software developer/);
  assert.match(sections.education, /Example University/);
  assert.match(sections.skills, /JavaScript/);
  assert.match(sections.experience, /Example Corp/);
  assert.match(sections.projects, /accessibility tool/);
  assert.match(sections.certifications, /AWS Certified/);
  assert.match(sections.awards, /First place/);
  assert.match(sections.additional, /Volunteer mentor/);
  assert.match(sections.languages, /English, Spanish/);
  assert.equal(sectionDetection.education.originalHeading, "Academic Background");
  assert.equal(sectionDetection.experience.originalHeading, "Professional Experience");
  assert.equal(sectionDetection.skills.originalHeading, "Technical Expertise");
  assert.equal(sectionDetection.awards.originalHeading, "Achievements");
  assert.equal(sectionDetection.education.status, "detected");
});

test("uses contextual signals for resumes without section headings", () => {
  const resume = [
    "Jordan Lee",
    "jordan@example.com",
    "Experienced software developer focused on building secure applications and improving platform reliability for growing teams across diverse product environments.",
    "Software Engineer at Acme | 2021 - Present",
    "- Developed a Node.js API that serves 5,000 users.",
    "B.Sc. Computer Science, State University, 2017 - 2021",
    "AWS Certified Solutions Architect, issued by Amazon, 2023",
    "JavaScript, React, Node.js, MongoDB, AWS",
    "Won first place at a university hackathon in 2022",
  ].join("\n");

  const { sections, sectionDetection } = extractResumeSections(resume);

  assert.equal(sections.contact.email, "jordan@example.com");
  assert.match(sections.summary, /Experienced software developer/);
  assert.equal(sectionDetection.summary.status, "needs_review");
  assert.match(sections.experience, /Software Engineer at Acme/);
  assert.match(sections.experience, /Developed a Node.js API/);
  assert.match(sections.education, /State University/);
  assert.match(sections.certifications, /AWS Certified/);
  assert.match(sections.skills, /JavaScript/);
  assert.match(sections.awards, /hackathon/);
  assert.equal(sectionDetection.experience.method, "semantic_context");
  assert.ok(sectionDetection.projects.status !== "detected");
});

test("does not infer sections from incidental mentions alone", () => {
  const { sections, sectionDetection, parseQuality } = extractResumeSections(
    "I gained experience with academic background research and project management. " +
    "This summary describes interests but does not contain a work history or degree."
  );

  assert.equal(sections.experience, null);
  assert.equal(sections.education, null);
  assert.equal(sectionDetection.experience.status, "not_detected");
  assert.equal(sectionDetection.education.status, "not_detected");
  assert.equal(parseQuality.parsedSectionCount, 0);
  assert.equal(parseQuality.coverage, 0);
});

test("marks a recognized heading with no content for review", () => {
  const { sections, sectionDetection } = extractResumeSections(
    "Education\nSkills\nJavaScript, React, Node.js"
  );

  assert.equal(sections.education, null);
  assert.equal(sectionDetection.education.status, "needs_review");
  assert.equal(sectionDetection.skills.status, "detected");
});

test("supports split headings and normalized punctuation", () => {
  const { sections, sectionDetection } = extractResumeSections(
    "Academic\nBackground\nB.Sc. Computer Science, Sample University\n" +
    "Extra-Curricular Activities:\nStudent mentor"
  );

  assert.match(sections.education, /Sample University/);
  assert.match(sections.additional, /Student mentor/);
  assert.equal(sectionDetection.education.originalHeading, "Academic Background");
});
