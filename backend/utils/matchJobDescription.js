import {
  canonicalizeSkill,
  extractSkills,
  getSkillAliases,
} from "./skillExtractor.js";

const TIER_1_KEYWORDS = new Set([
  "javascript", "typescript", "python", "java", "c++", "c#", "go", "rust",
  "swift", "kotlin", "react", "node.js", "mongodb", "postgresql", "mysql",
  "redis", "aws", "gcp", "azure", "docker", "kubernetes", "machine learning",
  "deep learning", "tensorflow", "pytorch", "opencv", "rest api", "graphql",
  "microservices", "sql", "nosql",
]);

const TIER_2_KEYWORDS = new Set([
  "agile", "scrum", "git", "linux", "postman", "figma", "jira", "jest",
  "html", "css", "tailwind", "bootstrap", "redux", "full-stack", "devops",
  "cloud", "serverless", "communication", "leadership", "problem solving",
]);

const REQUIRED_LANGUAGE =
  /\b(required|must have|must|required skill|mandatory|proficient|expertise in)\b/i;
const SECTION_KEYS = [
  "summary",
  "skills",
  "experience",
  "projects",
  "education",
  "certifications",
  "awards",
  "additional",
  "languages",
];

function getKeywordWeight(keyword) {
  const canonical = canonicalizeSkill(keyword);
  if (TIER_1_KEYWORDS.has(canonical)) return 3;
  if (TIER_2_KEYWORDS.has(canonical)) return 2;
  return 1;
}

function calculateMatchScore(jdKeywords, resumeKeywords) {
  if (jdKeywords.size === 0) return 0;

  let totalWeight = 0;
  let matchedWeight = 0;
  for (const keyword of jdKeywords) {
    const weight = getKeywordWeight(keyword);
    totalWeight += weight;
    if (resumeKeywords.has(keyword)) matchedWeight += weight;
  }
  return totalWeight ? Math.round((matchedWeight / totalWeight) * 100) : 0;
}

function countMentions(text, skill) {
  const matches = getSkillAliases(skill).flatMap((alias) => {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "gi");
    return [...text.matchAll(pattern)];
  });
  return matches.length;
}

function isExplicitlyRequired(text, skill) {
  return getSkillAliases(skill).some((alias) => {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(
      `(?:${REQUIRED_LANGUAGE.source})[^.\\n]{0,80}\\b${escaped}\\b|\\b${escaped}\\b[^.\\n]{0,80}(?:${REQUIRED_LANGUAGE.source})`,
      "i"
    );
    return pattern.test(text);
  });
}

function rankMissingSkills(skills, jobDescription) {
  return [...skills]
    .map((skill) => ({
      skill,
      priority:
        getKeywordWeight(skill) * 10 +
        Math.min(countMentions(jobDescription, skill), 3) +
        (isExplicitlyRequired(jobDescription, skill) ? 20 : 0),
    }))
    .sort((a, b) => b.priority - a.priority || a.skill.localeCompare(b.skill))
    .slice(0, 10)
    .map(({ skill }) => skill);
}

function scoreSections(sections, jdKeywords) {
  const scores = {};
  const denominator = [...jdKeywords].reduce(
    (total, keyword) => total + getKeywordWeight(keyword),
    0
  );

  for (const key of SECTION_KEYS) {
    const text = typeof sections?.[key] === "string" ? sections[key] : "";
    const sectionKeywords = new Set(
      extractSkills(text).all.map(canonicalizeSkill)
    );
    const matched = [...jdKeywords].filter((keyword) =>
      sectionKeywords.has(keyword)
    );
    const matchedWeight = matched.reduce(
      (total, keyword) => total + getKeywordWeight(keyword),
      0
    );
    scores[key] = {
      score: denominator ? Math.round((matchedWeight / denominator) * 100) : 0,
      matched,
    };
  }
  return scores;
}

function getMatchLabel(score, requirementCount) {
  if (requirementCount === 0) return "Unable to assess";
  if (score >= 80) return "Excellent Match";
  if (score >= 65) return "Good Match";
  if (score >= 45) return "Moderate Match";
  if (score >= 25) return "Weak Match";
  return "Poor Match";
}

function generateSuggestions(missingSkills, matchScore, sectionScores, requirementCount) {
  const suggestions = [];

  if (requirementCount === 0) {
    suggestions.push(
      "No recognized technical or professional requirements were found in this job description, so job compatibility could not be assessed."
    );
    return suggestions;
  }

  if (missingSkills.length) {
    suggestions.push(
      `If you have relevant experience with ${missingSkills.slice(0, 5).join(", ")}, make that evidence explicit in the appropriate resume section.`
    );
  }
  if (matchScore < 45 && sectionScores.skills.score < 40) {
    suggestions.push(
      "Review the job requirements against your actual skills; include only qualifications you can substantiate."
    );
  }
  if (sectionScores.projects.score < 30) {
    suggestions.push(
      "Where accurate, clarify your contribution, technologies, and outcomes in project descriptions."
    );
  }
  if (!suggestions.length) {
    suggestions.push("Your listed qualifications align with the recognized requirements in this job description.");
  }
  return suggestions;
}

export function matchJobDescription(sections, skillsAll, jobDescriptionText) {
  if (!sections || typeof sections !== "object") {
    throw new Error("matchJobDescription: sections must be an object.");
  }
  if (typeof jobDescriptionText !== "string" || jobDescriptionText.trim().length < 20) {
    throw new Error("matchJobDescription: job description text is too short or empty.");
  }

  const jdSkillResult = extractSkills(jobDescriptionText);
  const jdSkillNames = jdSkillResult.all;
  const jdKeywords = new Set(jdSkillNames.map(canonicalizeSkill));
  const resumeParts = [
    ...SECTION_KEYS.map((key) => sections[key]),
    ...(Array.isArray(skillsAll) ? skillsAll : []),
  ].filter((part) => typeof part === "string" && part.trim());
  const resumeKeywords = new Set(
    extractSkills(resumeParts.join("\n")).all.map(canonicalizeSkill)
  );

  const matchedSkills = jdSkillNames
    .filter((skill) => resumeKeywords.has(canonicalizeSkill(skill)))
    .sort((a, b) => a.localeCompare(b));
  const allMissingSkills = jdSkillNames.filter(
    (skill) => !resumeKeywords.has(canonicalizeSkill(skill))
  );
  const missingSkills = rankMissingSkills(allMissingSkills, jobDescriptionText);
  const matchScore = calculateMatchScore(jdKeywords, resumeKeywords);
  const sectionScores = scoreSections(sections, jdKeywords);
  const suggestions = generateSuggestions(
    missingSkills,
    matchScore,
    sectionScores,
    jdKeywords.size
  );

  return {
    matchScore,
    jobCompatibilityScore: matchScore,
    scoreType: "job_compatibility",
    matchLabel: getMatchLabel(matchScore, jdKeywords.size),
    totalJDKeywords: jdKeywords.size,
    matchedCount: matchedSkills.length,
    missingCount: allMissingSkills.length,
    matchedKeywords: matchedSkills,
    missingKeywords: missingSkills,
    matchedSkills,
    missingSkills,
    extraKeywords: [...resumeKeywords]
      .filter((keyword) => !jdKeywords.has(keyword))
      .sort()
      .slice(0, 20),
    sectionScores,
    relevantExperience: sectionScores.experience,
    relevantProjects: sectionScores.projects,
    suggestions,
  };
}
