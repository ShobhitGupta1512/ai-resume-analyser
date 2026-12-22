
import express from "express";

import {
  uploadResume,
  getUserResumes,
  getResumeById,
  saveAnalysisResult,
  updateAnalysisStatus,
  deleteResume,
} from "../controllers/resumeController.js";

import { protect } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/upload", upload.single("resume"), uploadResume);

router.get("/", getUserResumes);

router.get("/:resumeId", getResumeById);

router.patch("/:resumeId/analysis", saveAnalysisResult);

router.patch("/:resumeId/status", updateAnalysisStatus);

router.delete("/:resumeId", deleteResume);

export default router;
