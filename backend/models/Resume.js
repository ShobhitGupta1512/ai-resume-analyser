
import mongoose from "mongoose";

// ==========================================
// RESUME ANALYSIS SCHEMA
// ==========================================

const resumeSchema = new mongoose.Schema(
  {
    // Resume owner
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // FILE INFORMATION
    fileName: {
      type: String,
      required: true,
      trim: true,
    },

    originalName: {
      type: String,
      required: true,
      trim: true,
    },

    fileUrl: {
      type: String,
      default: "",
    },

    storageKey: {
      type: String,
      default: "",
    },

    fileSize: {
      type: Number,
      min: 0,
      default: 0,
    },

    mimeType: {
      type: String,
      default: "application/pdf",
    },

    // RESUME CONTENT
    extractedText: {
      type: String,
      default: "",
    },

    // AI ANALYSIS RESULTS
    atsScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },

    grade: {
      type: String,
      default: "",
    },

    sections: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    sectionDetection: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    skills: {
      type: mongoose.Schema.Types.Mixed,
      default: [],
    },

    matchResult: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    feedback: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // ANALYSIS STATUS
    status: {
      type: String,
      enum: ["uploaded", "processing", "completed", "failed"],
      default: "uploaded",
    },

    errorMessage: {
      type: String,
      default: "",
    },

    analyzedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// DATABASE INDEXES
resumeSchema.index({ userId: 1, createdAt: -1 });
resumeSchema.index({ userId: 1, status: 1 });

// EXPORT MODEL
const Resume =
  mongoose.models.Resume ||
  mongoose.model("Resume", resumeSchema);

export default Resume;
