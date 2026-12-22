
import mongoose from "mongoose";
import Resume from "../models/Resume.js";

// ==========================================
// 1. UPLOAD AND SAVE RESUME
// ==========================================

export const uploadResume = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please log in.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a resume PDF.",
      });
    }

    const isPdf =
      req.file.mimetype === "application/pdf" ||
      req.file.originalname?.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      return res.status(400).json({
        success: false,
        message: "Only PDF files are supported.",
      });
    }

    // Create resume document
    const resume = await Resume.create({
      userId,
      fileName: req.file.filename || req.file.originalname,
      originalName: req.file.originalname,
      fileUrl: req.file.path || "",
      storageKey: req.file.filename || "",
      fileSize: req.file.size || 0,
      mimeType: req.file.mimetype,
      status: "uploaded",
    });

    return res.status(201).json({
      success: true,
      message: "Resume uploaded successfully.",
      data: resume,
    });
  } catch (error) {
    console.error("Upload Resume Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to upload resume.",
      error: error.message,
    });
  }
};

// ==========================================
// 2. GET ALL USER RESUMES
// ==========================================

export const getUserResumes = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    const resumes = await Resume.find({ userId })
      .sort({ createdAt: -1 })
      .select("-extractedText");

    return res.status(200).json({
      success: true,
      count: resumes.length,
      data: resumes,
    });
  } catch (error) {
    console.error("Get User Resumes Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch resumes.",
    });
  }
};

// ==========================================
// 3. GET SINGLE RESUME
// ==========================================

export const getResumeById = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { resumeId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    if (!mongoose.isValidObjectId(resumeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume ID.",
      });
    }

    const resume = await Resume.findOne({
      _id: resumeId,
      userId,
    });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: resume,
    });
  } catch (error) {
    console.error("Get Resume Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch resume.",
    });
  }
};

// ==========================================
// 4. SAVE AI ANALYSIS RESULT
// ==========================================

export const saveAnalysisResult = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { resumeId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    if (!mongoose.isValidObjectId(resumeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume ID.",
      });
    }

    const {
      atsScore,
      grade,
      sections,
      sectionDetection,
      skills,
      matchResult,
      feedback,
    } = req.body;

    if (
      atsScore !== undefined &&
      (
        typeof atsScore !== "number" ||
        !Number.isFinite(atsScore) ||
        atsScore < 0 ||
        atsScore > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "ATS score must be a number between 0 and 100.",
      });
    }

    const resume = await Resume.findOneAndUpdate(
      { _id: resumeId, userId },
      {
        $set: {
          atsScore,
          grade,
          sections,
          sectionDetection,
          skills,
          matchResult,
          feedback,
          status: "completed",
          analyzedAt: new Date(),
          errorMessage: "",
        },
      },
      { new: true, runValidators: true }
    );

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Analysis results saved successfully.",
      data: resume,
    });
  } catch (error) {
    console.error("Save Analysis Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save analysis results.",
    });
  }
};

// ==========================================
// 5. UPDATE ANALYSIS STATUS
// ==========================================

export const updateAnalysisStatus = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { resumeId } = req.params;
    const { status, errorMessage } = req.body;

    const allowedStatuses = [
      "uploaded",
      "processing",
      "completed",
      "failed",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid analysis status.",
      });
    }

    const resume = await Resume.findOneAndUpdate(
      { _id: resumeId, userId },
      {
        $set: {
          status,
          errorMessage:
            status === "failed" ? errorMessage || "Analysis failed." : "",
        },
      },
      { new: true, runValidators: true }
    );

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Analysis status updated.",
      data: resume,
    });
  } catch (error) {
    console.error("Update Analysis Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update analysis status.",
    });
  }
};

// ==========================================
// 6. DELETE RESUME
// ==========================================

export const deleteResume = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { resumeId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized.",
      });
    }

    if (!mongoose.isValidObjectId(resumeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume ID.",
      });
    }

    const resume = await Resume.findOneAndDelete({
      _id: resumeId,
      userId,
    });

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Resume deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Resume Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete resume.",
    });
  }
};
