import { extractSkills } from "./skillExtractor.js";

const SECTION_ALIASES = {
  contact: [
    "contact", "contact information", "personal details", "contact details",
    "personal information", "email address", "phone number", "linkedin",
    "github", "portfolio",
  ],
  summary: [
    "summary", "professional summary", "career summary", "profile summary",
    "about me", "career objective", "professional profile", "objective",
    "introduction", "profile",
  ],
  education: [
    "education", "educational background", "academic background",
    "academic qualifications", "academic details", "qualifications",
    "university education",
  ],
  skills: [
    "skills", "technical skills", "technical expertise", "core competencies",
    "technical proficiency", "technology stack", "programming skills",
    "areas of expertise", "tech stack",
  ],
  experience: [
    "experience", "work experience", "professional experience",
    "employment history", "internship experience", "internships",
    "work history", "professional background", "industry experience",
  ],
  projects: [
    "project", "projects", "academic projects", "personal projects",
    "technical projects", "key projects", "project experience",
    "selected projects", "portfolio projects",
  ],
  certifications: [
    "certifications", "certificates", "professional certifications",
    "courses and certifications", "training", "training and certifications",
    "technical certifications", "licenses", "credentials",
  ],
  awards: [
    "awards", "achievements", "honors", "accomplishments", "recognitions",
    "academic achievements", "professional achievements", "scholarships",
    "achievements and activities", "achievements activities",
  ],
  additional: [
    "additional information", "extra curricular activities",
    "extracurricular activities", "leadership activities",
    "volunteer experience", "hobbies", "hobbies and interests", "activities",
    "positions of responsibility", "interests",
  ],
  languages: ["languages", "spoken languages"],
};

const SECTION_KEYS = Object.keys(SECTION_ALIASES);
const HEADER_LOOKUP = new Map(
  Object.entries(SECTION_ALIASES).flatMap(([section, aliases]) =>
    aliases.map((alias) => [normalizeHeading(alias), { section, alias }])
  )
);
const SORTED_ALIASES = Object.entries(SECTION_ALIASES)
  .flatMap(([section, aliases]) => aliases.map((alias) => ({ section, alias })))
  .sort((a, b) => b.alias.length - a.alias.length);

const DEGREE_PATTERN =
  /\b(b\.?\s?tech|b\.?\s?e\.?|b\.?\s?sc|bachelor(?:'s)?|m\.?\s?tech|m\.?\s?sc|master(?:'s)?|ph\.?\s?d|doctorate|diploma|associate degree)\b/i;
const INSTITUTION_PATTERN =
  /\b(university|universit(?:y|ies)|college|institute|school|faculty|cgpa|gpa|graduat(?:ed|ion))\b/i;
const DATE_RANGE_PATTERN =
  /\b(?:19|20)\d{2}\s*(?:-|–|—|to|until)\s*(?:(?:19|20)\d{2}|present|current)\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(?:(?:19|20)\d{2}|present|current)\b/i;
const ROLE_PATTERN =
  /\b(engineer|developer|analyst|designer|manager|intern|consultant|specialist|administrator|assistant|researcher|lead|director|coordinator|technician)\b/i;
const ACTION_PATTERN =
  /\b(built|developed|designed|implemented|created|deployed|launched|engineered|led|managed|optimized|automated|delivered)\b/i;
const PROJECT_CONTEXT_PATTERN =
  /\b(project|application|website|prototype|capstone|personal work|academic work)\b/i;
const AWARD_PATTERN =
  /\b(award|achievement|honou?r|accomplishment|recognition|scholarship|winner|finalist|hackathon|competition|first place|runner.up|recipient)\b/i;
const CERTIFICATION_PATTERN =
  /\b(certified|certification|certificate|license|licensed|course completion)\b/i;
const ADDITIONAL_PATTERN =
  /\b(volunteer(?:ing)?|extracurricular|extra.curricular|leadership activities|positions of responsibility|community service)\b/i;

function normalizeHeading(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/^\s*\d+[.)-]\s*/, "")
    .replace(/[’']/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/gi, " ")
    .trim()
    .toLowerCase();
}

function normalizeLine(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/\u00a0/g, " ")
    .replace(/[‐‑‒–—]/g, "-")
    .replace(/[ \t]+/g, " ")
    .trim();
}

const PHONE_PATTERN =
  /(?<!\d)(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?(?:\d{3,4}[\s.-]\d{3,4}|\d{10,15})(?!\d)/;

function parseContact(text) {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || null;
  const phone = (text.match(new RegExp(PHONE_PATTERN.source, "g")) || [])
    .find((candidate) => {
      const digitCount = candidate.replace(/\D/g, "").length;
      return digitCount >= 10 && digitCount <= 15;
    });
  const linkedin = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s,;|<>]+/i)?.[0] || null;
  const github = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s,;|<>]+/i)?.[0] || null;
  const portfolio = (text.match(/(?:https?:\/\/|www\.)[^\s,;|<>]+/gi) || [])
    .map((url) => url.replace(/[.,;:!?)}\]]+$/, ""))
    .find((url) => !/linkedin\.com|github\.com/i.test(url)) || null;
  const nameCandidate = lines
    .map((line) => line
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, " ")
      .replace(new RegExp(PHONE_PATTERN.source, "g"), " ")
      .replace(/(?:https?:\/\/|www\.)[^\s,;|<>]+/gi, " ")
      .replace(/(?:https?:\/\/)?(?:www\.)?(?:linkedin|github)\.com\/[^\s,;|<>]+/gi, " ")
      .replace(/\b(?:full\s+)?name\s*[:|-]|(?:email|phone|linkedin|github|portfolio)\s*[:|-]/gi, " ")
      .replace(/[|,;•]+/g, " ")
      .replace(/\s+/g, " ")
      .trim())
    .find((line) => line && !/^[\d\s()+.-]+$/.test(line));
  const firstLineIsName =
    nameCandidate &&
    nameCandidate.length <= 70 &&
    nameCandidate.split(/\s+/).length <= 6 &&
    /^[\p{L}][\p{L}\s.'-]*$/u.test(nameCandidate) &&
    !/\b(resume|curriculum vitae|engineer|developer|manager|email|phone|linkedin|github|portfolio)\b/i.test(nameCandidate);

  return {
    raw: text,
    name: firstLineIsName
      ? nameCandidate
      : null,
    email,
    phone: phone?.trim() || null,
    linkedin: linkedin?.replace(/[.,;:!?)}\]]+$/, "") || null,
    github: github?.replace(/[.,;:!?)}\]]+$/, "") || null,
    portfolio,
  };
}

function hasContactDetails(text) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:https?:\/\/|www\.)|linkedin\.com|github\.com/i.test(text)) {
    return true;
  }
  return (text.match(new RegExp(PHONE_PATTERN.source, "g")) || []).some((candidate) => {
    const digitCount = candidate.replace(/\D/g, "").length;
    return digitCount >= 10 && digitCount <= 15;
  });
}

function looksLikeInlineContent(section, remainder) {
  if (!remainder) return false;
  if (section === "education") {
    return DEGREE_PATTERN.test(remainder) || INSTITUTION_PATTERN.test(remainder);
  }
  if (section === "experience") {
    return DATE_RANGE_PATTERN.test(remainder) || ROLE_PATTERN.test(remainder);
  }
  if (section === "skills") {
    return extractSkills(remainder).totalCount >= 2 ||
      /[,;|•]/.test(remainder);
  }
  if (section === "projects") {
    return ACTION_PATTERN.test(remainder) || extractSkills(remainder).totalCount >= 2;
  }
  if (section === "certifications") {
    return CERTIFICATION_PATTERN.test(remainder) || /\b(aws|google|microsoft|coursera|udemy|oracle|meta)\b/i.test(remainder);
  }
  if (section === "awards") return AWARD_PATTERN.test(remainder);
  if (section === "additional") return ADDITIONAL_PATTERN.test(remainder);
  if (section === "contact") return hasContactDetails(remainder);
  return remainder.split(/\s+/).length >= 8;
}

function findHeading(lines, index) {
  const current = lines[index];
  const latexHeading = current.match(/^\s*\\section\*?\s*\{([^}]+)\}\s*$/i);
  const headingText = latexHeading?.[1] || current;
  const normalized = normalizeHeading(headingText);
  const exact = HEADER_LOOKUP.get(normalized);

  if (exact) {
    return {
      ...exact,
      originalHeading: headingText,
      inlineContent: "",
      consumed: 1,
    };
  }

  if (index + 1 < lines.length) {
    const combined = normalizeHeading(`${current} ${lines[index + 1]}`);
    const splitMatch = HEADER_LOOKUP.get(combined);
    if (splitMatch && current.split(/\s+/).length <= 3) {
      return {
        ...splitMatch,
        originalHeading: `${current} ${lines[index + 1]}`,
        inlineContent: "",
        consumed: 2,
      };
    }
  }

  const inlineMatch = headingText.match(/^(.+?)\s*[:|–—]\s*(.+)$/);
  if (!inlineMatch) return null;

  for (const { section, alias } of SORTED_ALIASES) {
    if (normalizeHeading(inlineMatch[1]) !== normalizeHeading(alias)) continue;
    if (!looksLikeInlineContent(section, normalizeHeading(inlineMatch[2]))) continue;

    return {
      section,
      alias,
      originalHeading: inlineMatch[1].trim(),
      inlineContent: inlineMatch[2].trim(),
      consumed: 1,
    };
  }

  return null;
}

function inferContextSection(line, context, index) {
  if (hasContactDetails(line)) {
    return { section: "contact", confidence: 0.96, method: "contact_pattern" };
  }
  if (index < 3 && line.length <= 70 && line.split(/\s+/).length <= 6 &&
      /^[\p{L}][\p{L}\s.'-]+$/u.test(line)) {
    return { section: "contact", confidence: 0.78, method: "contact_pattern" };
  }

  if (index < 5 && line.split(/\s+/).length >= 18 &&
      /\b(software|engineer|developer|professional|seeking|speciali[sz]e|experienced)\b/i.test(line)) {
    return { section: "summary", confidence: 0.68, method: "semantic_context" };
  }
  if (CERTIFICATION_PATTERN.test(line) &&
      (/\b(19|20)\d{2}\b/.test(context) || /\b(aws|google|microsoft|coursera|udemy|oracle|meta|issued by)\b/i.test(context))) {
    return { section: "certifications", confidence: 0.86, method: "semantic_context" };
  }
  if (AWARD_PATTERN.test(line) &&
      (/\b(19|20)\d{2}\b|university|college|organization|hackathon|competition/i.test(context))) {
    return { section: "awards", confidence: 0.84, method: "semantic_context" };
  }
  if ((DEGREE_PATTERN.test(line) || INSTITUTION_PATTERN.test(line)) &&
      DEGREE_PATTERN.test(context) && INSTITUTION_PATTERN.test(context)) {
    return { section: "education", confidence: 0.88, method: "semantic_context" };
  }
  if (DATE_RANGE_PATTERN.test(line) && ROLE_PATTERN.test(line) &&
      !DEGREE_PATTERN.test(line)) {
    return { section: "experience", confidence: 0.84, method: "semantic_context" };
  }
  if (ADDITIONAL_PATTERN.test(line)) {
    return { section: "additional", confidence: 0.72, method: "semantic_context" };
  }
  const skills = extractSkills(line);
  if (skills.totalCount >= 3 && /[,;|•]/.test(line) && line.length <= 240) {
    return { section: "skills", confidence: 0.78, method: "semantic_context" };
  }
  if (ACTION_PATTERN.test(line) && PROJECT_CONTEXT_PATTERN.test(context) &&
      extractSkills(context).totalCount >= 2) {
    return { section: "projects", confidence: 0.68, method: "semantic_context" };
  }

  return null;
}

function statusFor(confidence, hasContent) {
  if (!hasContent) return "needs_review";
  if (confidence >= 0.8) return "detected";
  if (confidence >= 0.55) return "needs_review";
  return "not_detected";
}

function buildDetection(section, content, source) {
  const hasContent = Boolean(
    content && (typeof content !== "string" || content.trim().length > 0)
  );
  const contentText = section === "contact" ? content?.raw : content;
  const confidence = source?.confidence ?? (hasContent ? 0.55 : 0);
  const status = source || hasContent ? statusFor(confidence, hasContent) : "not_detected";

  return {
    detected: status !== "not_detected",
    status,
    originalHeading: source?.originalHeading ?? null,
    confidence,
    method: source?.method ?? "not_detected",
    content: hasContent ? content : null,
    wordCount: typeof contentText === "string"
      ? contentText.trim().split(/\s+/).filter(Boolean).length
      : 0,
  };
}

export function extractResumeSections(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("extractResumeSections: input must be a non-empty string.");
  }

  const lines = text
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map(normalizeLine)
    .filter(Boolean);
  const records = lines.map((line) => ({ line, section: null, heading: false }));
  const contents = Object.fromEntries(SECTION_KEYS.map((key) => [key, []]));
  const sources = Object.fromEntries(SECTION_KEYS.map((key) => [key, null]));
  let activeSection = null;

  for (let index = 0; index < lines.length;) {
    const heading = findHeading(lines, index);
    if (heading) {
      activeSection = heading.section;
      records[index] = { line: lines[index], section: heading.section, heading: true };
      sources[heading.section] = {
        originalHeading: sources[heading.section]?.originalHeading || heading.originalHeading,
        confidence: 0.98,
        method: "heading_alias",
      };
      if (heading.inlineContent) contents[heading.section].push(heading.inlineContent);
      if (heading.consumed === 2) {
        records[index + 1] = { line: lines[index + 1], section: heading.section, heading: true };
      }
      index += heading.consumed;
      continue;
    }

    if (activeSection) {
      records[index].section = activeSection;
      contents[activeSection].push(lines[index]);
    }
    index += 1;
  }

  const unassigned = records
    .map((record, index) => ({ ...record, index }))
    .filter((record) => !record.section && !record.heading);

  const inferred = unassigned.map((record, position) => {
    const previous = unassigned[position - 1]?.line || "";
    const next = unassigned[position + 1]?.line || "";
    const context = `${previous} ${record.line} ${next}`;
    return {
      ...record,
      inference: inferContextSection(record.line, context, record.index),
    };
  });

  for (let index = 0; index < inferred.length; index += 1) {
    const record = inferred[index];
    let inference = record.inference;

    if (!inference) {
      const previous = inferred[index - 1];
      const next = inferred[index + 1];
      const previousIsBullet = /^\s*(?:[-•●▪◦*]|\d+[.)])\s+/.test(record.line);
      const adjacent =
        previous?.inference && previous.inference.section === next?.inference?.section
          ? previous.inference
          : previousIsBullet && previous?.inference
            ? previous.inference
            : null;

      if (adjacent && adjacent.section !== "contact") {
        inference = {
          ...adjacent,
          confidence: Math.min(adjacent.confidence, 0.76),
        };
      }
    }

    if (!inference) continue;

    contents[inference.section].push(record.line);
    records[record.index].section = inference.section;
    if (!sources[inference.section] ||
        inference.confidence > sources[inference.section].confidence) {
      sources[inference.section] = {
        originalHeading: null,
        confidence: inference.confidence,
        method: inference.method,
      };
    }
  }

  const rawSections = Object.fromEntries(
    SECTION_KEYS.map((key) => [key, contents[key].join("\n").trim() || null])
  );
  const contact = rawSections.contact ? parseContact(rawSections.contact) : null;
  const sections = { ...rawSections, contact };
  const sectionDetection = Object.fromEntries(
    SECTION_KEYS.map((key) => [
      key,
      buildDetection(key, sections[key], sources[key]),
    ])
  );
  const totalWordCount = lines.join(" ").split(/\s+/).filter(Boolean).length;
  const unclassifiedText = records
    .filter((record) => !record.section && !record.heading)
    .map((record) => record.line)
    .join("\n");
  const unclassifiedWordCount = unclassifiedText.split(/\s+/).filter(Boolean).length;
  const parsedSectionCount = Object.values(sections)
    .filter((content) => typeof content === "string" ? content.trim() : content?.raw?.trim())
    .length;

  return {
    sections,
    sectionDetection,
    parseQuality: {
      parsedSectionCount,
      totalWordCount,
      unclassifiedWordCount,
      coverage: totalWordCount
        ? Math.round(((totalWordCount - unclassifiedWordCount) / totalWordCount) * 100)
        : 0,
      unclassifiedText,
    },
  };
}

export function extractSections(text) {
  return extractResumeSections(text).sections;
}

export function getSection(sections, key) {
  return sections?.[key] ?? "";
}

export function listAvailableSections(sections) {
  return Object.entries(sections)
    .filter(([, value]) => value !== null && value !== "")
    .map(([key]) => key);
}
