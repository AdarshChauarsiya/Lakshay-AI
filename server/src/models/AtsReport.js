import mongoose from 'mongoose';

const atsReportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' },
    jobTitle: String,
    company: String,
    jobDescription: { type: String, select: false },
    score: Number,
    breakdown: { keywords: Number, skills: Number, experience: Number, structure: Number, impact: Number },
    matchedKeywords: [String],
    missingKeywords: [String],
    requiredSkills: [String],
    matchedSkills: [String],
    missingSkills: [String],
    formattingIssues: [String],
    weakBullets: [{ original: String, issue: String, rewrite: String }],
    actionVerbs: [String],
    recommendations: [{ title: String, detail: String, priority: String }],
    aiSource: { type: String, enum: ['ai', 'rules'], default: 'rules' },
  },
  { timestamps: true },
);

atsReportSchema.index({ user: 1, createdAt: -1 });

export const AtsReport = mongoose.model('AtsReport', atsReportSchema);
