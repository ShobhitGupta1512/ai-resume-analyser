import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { extractResumeSections } from "../utils/extractSections.js";
import { extractPdfText } from "../utils/pdfText.js";

const loadFixture = (name) =>
  readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

const fixtures = [
  {
    name: "latex_single_column.txt",
    sections: ["summary", "skills", "education"],
    email: "jordan.rivera@example.com",
    nameValue: "Jordan Rivera",
  },
  {
    name: "word_style.txt",
    sections: ["summary", "education", "skills", "experience"],
    email: "taylor.morgan@example.org",
    nameValue: "Taylor Morgan",
  },
  {
    name: "two_column.txt",
    sections: ["skills", "education", "experience", "projects"],
    email: "casey.park@example.net",
    nameValue: "Casey Park",
  },
  {
    name: "all_caps.txt",
    sections: ["summary", "education", "skills", "experience"],
    email: "RILEY.CHEN@example.com",
    nameValue: "RILEY CHEN",
  },
  {
    name: "alternative_headings.txt",
    sections: ["summary", "education", "skills", "experience", "projects", "certifications", "awards", "additional", "languages"],
    email: "alex.kim@example.com",
    nameValue: "Alex Kim",
  },
];

for (const fixture of fixtures) {
  test(`extracts contact and section boundaries from ${fixture.name}`, () => {
    const { sections, sectionDetection } = extractResumeSections(loadFixture(fixture.name));

    assert.equal(sections.contact.name, fixture.nameValue);
    assert.equal(sections.contact.email, fixture.email);
    for (const key of fixture.sections) {
      assert.ok(sections[key], `${key} should be extracted`);
      assert.ok(sectionDetection[key].wordCount > 0);
      assert.ok(sectionDetection[key].confidence > 0);
    }

    if (sections.experience && sections.projects) {
      assert.ok(!sections.experience.includes(sections.projects));
    }
  });
}

test("extracts links separately and preserves case-sensitive profile names", () => {
  const { sections } = extractResumeSections(
    "Contact Information\n" +
    "Avery Taylor | avery@example.com | +1 415 555 0134 | " +
    "https://www.linkedin.com/in/AveryTaylor7 | " +
    "https://github.com/AveryTaylor42 | https://AveryTaylor.dev"
  );

  assert.equal(sections.contact.name, "Avery Taylor");
  assert.equal(sections.contact.email, "avery@example.com");
  assert.equal(sections.contact.phone, "+1 415 555 0134");
  assert.equal(sections.contact.linkedin, "https://www.linkedin.com/in/AveryTaylor7");
  assert.equal(sections.contact.github, "https://github.com/AveryTaylor42");
  assert.equal(sections.contact.portfolio, "https://AveryTaylor.dev");
});

test("reconstructs the two-column fixture before extracting its sections", () => {
  const lines = loadFixture("two_column.txt").split(/\r?\n/).filter(Boolean);
  const rightColumnStart = lines.findIndex((line) => line === "WORK EXPERIENCE");
  const leftColumn = lines.slice(0, rightColumnStart);
  const rightColumn = lines.slice(rightColumnStart);
  const pdfData = {
    Pages: [{
      Width: 100,
      Texts: [
        ...leftColumn.map((line, index) => ({
          x: 10,
          y: index + 1,
          w: 30,
          R: [{ T: encodeURIComponent(line) }],
        })),
        ...rightColumn.map((line, index) => ({
          x: 75,
          y: index + 1,
          w: 20,
          R: [{ T: encodeURIComponent(line) }],
        })),
      ],
    }],
  };
  const text = extractPdfText(pdfData);
  const { sections } = extractResumeSections(text);

  assert.ok(text.indexOf("EDUCATION") < text.indexOf("WORK EXPERIENCE"));
  assert.match(sections.education, /Eastbridge Institute/);
  assert.match(sections.experience, /Atlas Labs/);
  assert.match(sections.projects, /monitoring dashboard/);
});
