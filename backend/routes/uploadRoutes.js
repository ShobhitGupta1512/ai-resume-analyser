/**
 * routes/uploadRoutes.js
 * AI Resume Analyser — Resume Upload & Analysis Routes
 *
 * FIXES:
 *  1. User model import was "../models/user.js" (lowercase u) — on case-sensitive
 *     file systems (Linux/prod) this throws "Cannot find module". Fixed to "../models/User.js".
 *  2. addResumeEntry() no longer calls save() internally; the route must call
 *     user.save() explicitly (done below).
 *  3. History save wrapped in its own try/catch so a DB error never blocks
 *     the analysis response being sent to the client.
 *  4. matchResult defaults to null (not undefined) so JSON response is clean.
 *  5. Feedback route: 'sections' validation was the only guard — added graceful
 *     fallback for missing atsScore/matchResult.
 *  6. All responses consistently use { success: true/false, ... }.
 *  7. parsePDF helper: added page-break newline fix to prevent merged words
 *     across page boundaries.
 */

import express       from "express";
import multer        from "multer";
import PDFParser     from "pdf2json";
import fs            from "fs";
import path          from "path";
import { cleanResumeText }     from "../utils/cleanResumeText.js";
import { extractSkills }       from "../utils/skillExtractor.js";
import { extractResumeSections } from "../utils/extractSections.js";
import { extractPdfText }      from "../utils/pdfText.js";
import { scoreResume }         from "../utils/scoreResume.js";
import { matchJobDescription } from "../utils/matchJobDescription.js";
import { generateFeedback }    from "../utils/generateFeedback.js";
import { protect }             from "../middleware/authMiddleware.js";
import User                    from "../models/User.js"; // ← fixed casing

const router = express.Router();

// ── Multer Config ──────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads/";
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Sanitise filename to prevent path traversal
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === ".pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are supported."), false);
    }
  },
});

// ── Helper: parse PDF → raw text ───────────────────────────────────────────────
const parsePDF = (filePath) => {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser(null, 1);
    pdfParser.on("pdfParser_dataError", (errData) => {
      reject(new Error(errData.parserError));
    });
    pdfParser.on("pdfParser_dataReady", (pdfData) => {
      try {
        resolve(extractPdfText(pdfData));
      } catch (error) {
        reject(error);
      }
    });

    pdfParser.loadPDF(filePath);
  });
};

// ── Helper: silently delete a temp file ──────────────────────────────────────
const deleteFile = (filePath) => {
  fs.unlink(filePath, (err) => {
    if (err) console.warn(`⚠️  Could not delete temp file: ${filePath}`);
  });
};

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/upload   (protected)
// Form-data: resumeFile (PDF file; legacy "resume" is also accepted)
// ══════════════════════════════════════════════════════════════════════════════
router.post(
  "/upload",
  protect,
  upload.fields([
    { name: "resumeFile", maxCount: 1 },
    { name: "resume", maxCount: 1 },
  ]),
  async (req, res) => {
  const uploadedFiles = [
    ...(req.files?.resumeFile || []),
    ...(req.files?.resume || []),
  ];
  if (uploadedFiles.length > 1) {
    uploadedFiles.forEach((file) => deleteFile(file.path));
    return res.status(400).json({
      success: false,
      error: "Upload exactly one resume file.",
    });
  }
  const resumeFile = uploadedFiles[0];
  if (!resumeFile) {
    return res.status(400).json({ success: false, error: "No resume file uploaded." });
  }

  const filePath       = resumeFile.path;
  const jobDescription = req.body?.jobDescription?.trim() || null;

  try {
    // ── 1. Parse PDF ──────────────────────────────────────────────────────────
    const rawText = await parsePDF(filePath);

    if (!rawText || rawText.trim().length < 50) {
      deleteFile(filePath);
      return res.status(422).json({
        success: false,
        error:   "Could not extract readable text from this PDF. It may be scanned or image-only; OCR is required.",
      });
    }

    // ── 2. Clean + section extraction ────────────────────────────────────────
    const normText = cleanResumeText(rawText);
    const { sections, sectionDetection, parseQuality } = extractResumeSections(normText);
    if (parseQuality.parsedSectionCount === 0 || parseQuality.coverage < 30) {
      deleteFile(filePath);
      return res.status(422).json({
        success: false,
        error: "Readable text was extracted, but the resume sections could not be classified reliably. Try a text-based PDF or an OCR-processed copy; no ATS score was generated.",
      });
    }

    // ── 3. Skill extraction (scan all relevant sections) ──────────────────────
    const skillsInput = [
      sections.skills,
      sections.summary,
      sections.experience,
      sections.education,
      sections.projects,
      sections.certifications,
      sections.awards,
      sections.additional,
      sections.languages,
    ]
      .filter(Boolean)
      .join(" ");

    const { grouped, all, totalCount } = extractSkills(skillsInput);

    // ── 4. ATS Score ──────────────────────────────────────────────────────────
    const atsScore = scoreResume(
      sections,
      { grouped, all, totalCount },
      normText,
      sectionDetection
    );

    // ── 5. Job description match (optional) ──────────────────────────────────
    let matchResult = null;
    if (jobDescription) {
      try {
        matchResult = matchJobDescription(sections, all, jobDescription);
      } catch (err) {
        console.warn("⚠️  matchJobDescription failed:", err.message);
        // matchResult stays null — not fatal
      }
    }

    // ── 6. AI Feedback ───────────────────────────────────────────────────────
    let feedback = null;
    try {
      feedback = await generateFeedback({
        sections,
        atsScore,
        matchResult,
        jobDescription,
        sectionDetection,
      });
    } catch (err) {
      console.warn("⚠️  generateFeedback failed:", err.message);
      feedback = {
        overallFeedback:  "AI feedback unavailable at the moment.",
        strengths:        [],
        improvements:     [],
        missingKeywords:  matchResult?.missingKeywords || [],
        rewrittenSummary: null,
        quickWins:        [],
        source:           "fallback",
      };
    }

    // ── 7. Delete temp file ───────────────────────────────────────────────────
    deleteFile(filePath);

    // ── 8. Save to history (non-blocking — never fails the response) ──────────
    try {
      const user = await User.findById(req.user.id);
      if (user) {
        user.addResumeEntry({           // synchronous mutation
          fileName:    resumeFile.originalname,
          atsScore:    atsScore.totalScore,
          grade:       atsScore.grade,
          sections,
          sectionDetection,
          skills:      { grouped, all, totalCount },
          matchResult,
          feedback,
        });
        await user.save();             // single save call
      }
    } catch (historyErr) {
      console.warn("⚠️  Could not save resume history:", historyErr.message);
    }

    // ── 9. Send response ──────────────────────────────────────────────────────
    return res.status(200).json({
      success:  true,
      message:  "Resume analysed successfully.",
      filename: resumeFile.originalname,
      sections: {
        contact:        sections.contact        || null,
        summary:        sections.summary        || null,
        experience:     sections.experience     || null,
        education:      sections.education      || null,
        projects:       sections.projects       || null,
        certifications: sections.certifications || null,
        skills:         sections.skills         || null,
        awards:         sections.awards         || null,
        additional:     sections.additional     || null,
        languages:      sections.languages      || null,
      },
      sectionDetection,
      skills:      { grouped, all, totalCount },
      atsScore,
      matchResult,
      feedback,
    }
    );

  } catch (error) {
    console.error("❌ Upload error:", error);
    deleteFile(filePath);
    return res.status(500).json({
      success: false,
      error:   error.message || "Failed to analyse resume.",
    });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/match   (protected)
// Body: { sections, skillsAll, jobDescription }
// ══════════════════════════════════════════════════════════════════════════════
router.post("/match", protect, async (req, res) => {
  const { sections, skillsAll, jobDescription } = req.body;

  if (!sections || !jobDescription) {
    return res.status(400).json({
      success: false,
      error:   "Both 'sections' and 'jobDescription' are required.",
    });
  }

  try {
    const matchResult = matchJobDescription(sections, skillsAll || [], jobDescription);
    return res.status(200).json({ success: true, matchResult });
  } catch (error) {
    console.error("❌ Match error:", error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/feedback   (protected)
// Body: { sections, atsScore?, matchResult?, jobDescription? }
// ══════════════════════════════════════════════════════════════════════════════
router.post("/feedback", protect, async (req, res) => {
  const { sections, atsScore, matchResult, jobDescription, sectionDetection } = req.body;

  if (!sections) {
    return res.status(400).json({ success: false, error: "'sections' is required." });
  }

  try {
    const feedback = await generateFeedback({
      sections,
      atsScore:       atsScore       || null,
      matchResult:    matchResult    || null,
      jobDescription: jobDescription || null,
      sectionDetection: sectionDetection || {},
    });
    return res.status(200).json({ success: true, feedback });
  } catch (error) {
    console.error("❌ Feedback error:", error.message);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/history   (protected)
// ══════════════════════════════════════════════════════════════════════════════
router.get("/history", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("resumeHistory");
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found." });
    }
    return res.status(200).json({ success: true, history: user.resumeHistory });
  } catch (error) {
    console.error("❌ History fetch error:", error.message);
    return res.status(500).json({ success: false, error: "Failed to fetch history." });
  }
});

// ══════════════════════════════════════════════════════════════════════════════
// DELETE /api/history/:id   (protected)
// ══════════════════════════════════════════════════════════════════════════════
router.delete("/history/:id", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found." });
    }

    const before = user.resumeHistory.length;
    user.resumeHistory = user.resumeHistory.filter(
      (entry) => entry._id.toString() !== req.params.id
    );

    if (user.resumeHistory.length === before) {
      return res.status(404).json({ success: false, error: "History entry not found." });
    }

    await user.save();
    return res.status(200).json({ success: true, message: "History entry deleted." });
  } catch (error) {
    console.error("❌ History delete error:", error.message);
    return res.status(500).json({ success: false, error: "Failed to delete history entry." });
  }
});

export default router;