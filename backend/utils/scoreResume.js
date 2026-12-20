const WEIGHTS = {
  contact: 10,
  summary: 10,
  education: 10,
  skills: 15,
  experience: 15,
  projects: 15,
  certificationsAchievements: 10,
  formatting: 15,
};

const ACTION_VERBS = [
  "built", "developed", "designed", "implemented", "created", "deployed",
  "integrated", "optimized", "led", "managed", "delivered", "engineered",
  "automated", "improved", "reduced", "increased", "launched", "maintained",
];

const DEGREE_PATTERN =
  /\b(b\.?\s?tech|b\.?\s?e\.?|b\.?\s?sc|bachelor(?:'s)?|m\.?\s?tech|m\.?\s?sc|master(?:'s)?|ph\.?\s?d|doctorate|diploma)\b/i;
const INSTITUTION_PATTERN =
  /\b(university|college|institute|school|academic|graduat(?:ed|ion)|cgpa|gpa)\b/i;
const CERTIFICATION_PATTERN =
  /\b(certified|certification|certificate|license|licensed|course completion)\b/i;
const ISSUER_PATTERN =
  /\b(aws|amazon|google|microsoft|meta|coursera|udemy|oracle|linkedin learning|ibm|issued by)\b/i;
const DATE_PATTERN = /\b(?:19|20)\d{2}\b/;
const METRIC_PATTERN =
  /\b\d+(?:\.\d+)?\s?(?:%|percent|users|customers|requests|projects|hours|days|weeks|months|years|x)\b|\b\d{1,3}%/gi;

const clamp = (value, max) => Math.max(0, Math.min(max, Math.round(value)));
const wordCount = (value) => value.trim().split(/\s+/).filter(Boolean).length;
const countUniqueMatches = (text, terms) =>
  terms.filter((term) => new RegExp(`\\b${term}\\b`, "i").test(text)).length;
const countMetrics = (text) => new Set(text.match(METRIC_PATTERN) || []).size;

function scoreContact(contact) {
  const fields = [
    ["Name", contact?.name, 2],
    ["Email", contact?.email, 2],
    ["Phone", contact?.phone, 2],
    ["Professional profile", contact?.linkedin || contact?.github, 2],
    ["Portfolio", contact?.portfolio, 2],
  ];
  const breakdown = fields.map(([label, value, points]) => ({
    label,
    score: value ? points : 0,
    max: points,
  }));
  return {
    score: breakdown.reduce((total, item) => total + item.score, 0),
    breakdown,
  };
}

function scoreSummary(summary) {
  const text = typeof summary === "string" ? summary.trim() : "";
  if (!text) return { score: 0, breakdown: [{ label: "Summary content", score: 0, max: 10 }] };

  const words = wordCount(text);
  const actionCount = countUniqueMatches(text, ACTION_VERBS);
  const metricCount = countMetrics(text);
  const actionPoints = actionCount > 0 ? 2 : 0;
  const metricPoints = metricCount > 0 ? 2 : 0;
  const rolePoints = /\b(role|speciali[sz]e|expertise|professional|engineer|developer)\b/i.test(text) ? 2 : 0;
  const lengthPoints = words >= 25 ? 3 : words >= 10 ? 2 : 0;
  const score = 1 + lengthPoints + actionPoints + metricPoints + rolePoints;

  return {
    score: clamp(score, WEIGHTS.summary),
    breakdown: [
      { label: "Summary content present", score: 1, max: 1 },
      { label: "Word count", score: lengthPoints, max: 3 },
      { label: "Action-oriented language", score: actionPoints, max: 2 },
      { label: "Measurable outcomes", score: metricPoints, max: 2 },
      { label: "Role-specific profile", score: rolePoints, max: 2 },
    ],
  };
}

function scoreEducation(education) {
  const text = typeof education === "string" ? education.trim() : "";
  if (!text) return { score: 0, breakdown: [{ label: "Education content", score: 0, max: 10 }] };

  const degreePoints = DEGREE_PATTERN.test(text) ? 3 : 0;
  const institutionPoints = INSTITUTION_PATTERN.test(text) ? 2 : 0;
  const datePoints = DATE_PATTERN.test(text) ? 1 : 0;
  const fieldPoints = /\b(computer science|engineering|information technology|data science|mathematics|business|science)\b/i.test(text) ? 1 : 0;
  const detailPoints = wordCount(text) >= 12 ? 1 : 0;
  const distinctionPoints = /\b(gpa|cgpa|distinction|honou?rs?|first class)\b/i.test(text) ? 1 : 0;
  const score = 1 + degreePoints + institutionPoints + datePoints +
    fieldPoints + detailPoints + distinctionPoints;

  return {
    score: clamp(score, WEIGHTS.education),
    breakdown: [
      { label: "Education content present", score: 1, max: 1 },
      { label: "Degree or qualification", score: degreePoints, max: 3 },
      { label: "Institution", score: institutionPoints, max: 2 },
      { label: "Dates and field of study", score: datePoints + fieldPoints, max: 2 },
      { label: "Academic detail", score: detailPoints + distinctionPoints, max: 2 },
    ],
  };
}

function scoreSkills(skillsData) {
  const skills = Array.isArray(skillsData?.all) ? skillsData.all : [];
  const total = new Set(skills.map((skill) => String(skill).toLowerCase())).size;
  const categories = Object.keys(skillsData?.grouped || {}).length;
  let skillPoints = 0;
  if (total >= 20) skillPoints = 12;
  else if (total >= 13) skillPoints = 10;
  else if (total >= 8) skillPoints = 8;
  else if (total >= 4) skillPoints = 6;
  else if (total > 0) skillPoints = 3;
  const groupPoints = categories >= 4
    ? 3
    : categories >= 2
      ? 2
      : categories === 1 && total >= 5
        ? 1
        : 0;

  return {
    score: clamp(skillPoints + groupPoints, WEIGHTS.skills),
    breakdown: [
      { label: "Unique skills", score: skillPoints, max: 12, value: total },
      { label: "Skill group coverage", score: groupPoints, max: 3, value: categories },
    ],
  };
}

function scoreWorkContent(value, max, skillsData) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return { score: 0, breakdown: [{ label: "Content", score: 0, max }] };

  const words = wordCount(text);
  const actions = countUniqueMatches(text, ACTION_VERBS);
  const metrics = countMetrics(text);
  const bullets = (text.match(/(?:^|\n)\s*(?:[-•●▪◦*]|\d+[.)])\s+/g) || []).length;
  const technologyCount = (skillsData?.all || []).filter((skill) =>
    text.toLowerCase().includes(String(skill).toLowerCase())
  ).length;
  const lengthPoints = words >= 80 ? 4 : words >= 35 ? 3 : words >= 15 ? 2 : 0;
  const actionPoints = actions >= 3 ? 3 : actions > 0 ? 2 : 0;
  const metricPoints = metrics >= 2 ? 3 : metrics > 0 ? 2 : 0;
  const bulletPoints = bullets >= 3 ? 2 : bullets > 0 ? 1 : 0;
  const technologyPoints = technologyCount >= 2 ? 2 : 0;
  const score = 1 + lengthPoints + actionPoints + metricPoints +
    bulletPoints + technologyPoints;

  return {
    score: clamp(score, max),
    breakdown: [
      { label: "Content present", score: 1, max: 1 },
      { label: "Content length", score: lengthPoints, max: 4, value: words },
      { label: "Distinct action verbs", score: actionPoints, max: 3, value: actions },
      { label: "Measurable outcomes", score: metricPoints, max: 3, value: metrics },
      { label: "Bulleted achievements", score: bulletPoints, max: 2, value: bullets },
      { label: "Relevant technologies", score: technologyPoints, max: 2, value: technologyCount },
    ],
  };
}

function scoreCredentials(sections) {
  const certification = typeof sections.certifications === "string" ? sections.certifications.trim() : "";
  const awards = typeof sections.awards === "string" ? sections.awards.trim() : "";

  const certificationChecks = [
    { label: "Certification content", score: certification ? 1 : 0, max: 1 },
    { label: "Credential evidence", score: certification && CERTIFICATION_PATTERN.test(certification) ? 2 : 0, max: 2 },
    { label: "Recognized issuer", score: certification && ISSUER_PATTERN.test(certification) ? 1 : 0, max: 1 },
    { label: "Date provided", score: certification && DATE_PATTERN.test(certification) ? 1 : 0, max: 1 },
  ];
  const awardChecks = [
    { label: "Achievement content", score: awards ? 1 : 0, max: 1 },
    { label: "Recognition evidence", score: awards && /\b(award|winner|finalist|scholarship|recognition|honou?rs?|first place|recipient)\b/i.test(awards) ? 2 : 0, max: 2 },
    { label: "Date provided", score: awards && DATE_PATTERN.test(awards) ? 1 : 0, max: 1 },
    { label: "Achievement detail", score: awards && wordCount(awards) >= 12 ? 1 : 0, max: 1 },
  ];
  const certificationScore = certificationChecks.reduce((sum, check) => sum + check.score, 0);
  const awardScore = awardChecks.reduce((sum, check) => sum + check.score, 0);

  return {
    score: clamp(certificationScore + awardScore, WEIGHTS.certificationsAchievements),
    breakdown: [...certificationChecks, ...awardChecks],
  };
}

function scoreFormatting(rawText, sections, sectionDetection) {
  const raw = typeof rawText === "string" ? rawText.trim() : "";
  const sectionText = [
    sections.contact?.raw,
    sections.summary,
    sections.education,
    sections.skills,
    sections.experience,
    sections.projects,
    sections.certifications,
    sections.awards,
    sections.additional,
    sections.languages,
  ].filter((value) => typeof value === "string" && value.trim()).join("\n");
  const text = sectionText || raw;
  if (!text) return { score: 0, breakdown: [{ label: "Readable text", score: 0, max: 15 }] };

  const headingNames = new Set(
    Object.values(sectionDetection || {})
      .map((detection) => detection?.originalHeading?.trim().toLowerCase())
      .filter(Boolean)
  );
  const lines = (raw || text).split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !headingNames.has(line.toLowerCase()));
  const words = wordCount(text);
  const bulletLines = lines.filter((line) => /^(?:[-•●▪◦*]|\d+[.)])\s+/.test(line)).length;
  const presentSections = ["summary", "education", "skills", "experience", "projects", "certifications", "awards"]
    .filter((key) => Boolean(sections[key])).length;
  const lengthScore = words >= 200 && words <= 1000 ? 5 : words >= 120 && words <= 1400 ? 3 : 1;
  const structureScore = presentSections >= 5 ? 4 : presentSections >= 3 ? 3 : presentSections > 0 ? 1 : 0;
  const bulletScore = bulletLines >= 3 ? 3 : bulletLines > 0 ? 2 : 0;
  const readableLines = lines.filter((line) => line.length <= 180).length;
  const readabilityScore = lines.length > 0 && readableLines / lines.length >= 0.8 ? 3 : 1;

  return {
    score: clamp(lengthScore + structureScore + bulletScore + readabilityScore, WEIGHTS.formatting),
    breakdown: [
      { label: "Resume length", score: lengthScore, max: 5, value: words },
      { label: "Recognized structure", score: structureScore, max: 4 },
      { label: "Bullet formatting", score: bulletScore, max: 3 },
      { label: "Line readability", score: readabilityScore, max: 3 },
    ],
  };
}

function getGrade(score) {
  if (score >= 90) return { grade: "A+", label: "Excellent", color: "#10b981" };
  if (score >= 80) return { grade: "A", label: "Very Good", color: "#22c55e" };
  if (score >= 70) return { grade: "B", label: "Good", color: "#84cc16" };
  if (score >= 60) return { grade: "C", label: "Developing", color: "#eab308" };
  if (score >= 45) return { grade: "D", label: "Needs Work", color: "#f97316" };
  return { grade: "F", label: "Needs Improvement", color: "#ef4444" };
}

function createCategory(scoreResult, max) {
  const reasons = scoreResult.breakdown.map((check) => {
    if (typeof check.score === "number" && typeof check.max === "number") {
      const observed = check.value === undefined ? "" : ` (${check.value} observed)`;
      return `${check.label}: ${check.score}/${check.max} points${observed}.`;
    }
    return `${check.label}: ${check.value} observed.`;
  });

  return {
    score: clamp(scoreResult.score, max),
    max,
    weight: max,
    breakdown: scoreResult.breakdown,
    reasons,
  };
}

function generateSuggestions(categories, sectionDetection) {
  const suggestions = [];
  if (categories.summary.score < 6) {
    suggestions.push("Strengthen your summary with your target role, verified strengths, and outcomes you can substantiate.");
  }
  if (categories.experience.score < 8) {
    suggestions.push("If you have relevant work, internship, freelance, or volunteer experience, clarify your contribution and verifiable impact.");
  }
  if (categories.projects.score < 8) {
    suggestions.push("Improve existing project descriptions with the problem, your contribution, technologies used, and any verifiable result.");
  }
  if (categories.skills.score < 8) {
    suggestions.push("Review the role requirements against your actual skills and list only those you can substantiate.");
  }
  if (categories.certificationsAchievements.score < 4) {
    suggestions.push("Include relevant certifications or achievements only if you have earned or completed them.");
  }
  if (categories.contact.score < 8) {
    suggestions.push("Complete your contact details and include a professional profile link.");
  }

  const reviewSections = Object.entries(sectionDetection || {})
    .filter(([, detection]) => detection?.status === "needs_review")
    .map(([key]) => key);
  if (reviewSections.length) {
    suggestions.push(`Review the section classification for: ${reviewSections.join(", ")}.`);
  }
  return suggestions;
}

export function scoreResume(sections, skillsData, rawText, sectionDetection = {}) {
  sections = sections && typeof sections === "object" ? sections : {};
  const categoryScores = {
    contact: createCategory(scoreContact(sections.contact), WEIGHTS.contact),
    summary: createCategory(scoreSummary(sections.summary), WEIGHTS.summary),
    education: createCategory(scoreEducation(sections.education), WEIGHTS.education),
    skills: createCategory(scoreSkills(skillsData), WEIGHTS.skills),
    experience: createCategory(scoreWorkContent(sections.experience, WEIGHTS.experience, skillsData), WEIGHTS.experience),
    projects: createCategory(scoreWorkContent(sections.projects, WEIGHTS.projects, skillsData), WEIGHTS.projects),
    certificationsAchievements: createCategory(scoreCredentials(sections), WEIGHTS.certificationsAchievements),
    formatting: createCategory(
      scoreFormatting(rawText, sections, sectionDetection),
      WEIGHTS.formatting
    ),
  };

  const totalScore = Object.values(categoryScores).reduce((total, category) => total + category.score, 0);
  const { grade, label, color } = getGrade(totalScore);

  return {
    totalScore,
    generalScore: totalScore,
    scoreType: "general_resume_quality",
    maxScore: 100,
    grade,
    label,
    color,
    categories: categoryScores,
    suggestions: generateSuggestions(categoryScores, sectionDetection),
  };
}
