import mongoose from 'mongoose';

const roleMatchSchema = new mongoose.Schema(
  {
    roleId: String,
    title: String,
    score: Number,
    matchedSkills: [String],
    missingSkills: [String],
    reason: String,
  },
  { _id: false },
);

const resumeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    label: { type: String, default: 'My Resume' },
    fileName: String,
    fileType: { type: String, enum: ['pdf', 'docx', 'text'] },
    rawText: { type: String, select: false },
    wordCount: Number,
    parsed: {
      name: String,
      email: String,
      phone: String,
      links: [String],
      sections: [String],
      missingSections: [String],
      experienceYears: Number,
      skills: {
        languages: [String],
        frontend: [String],
        backend: [String],
        databases: [String],
        cloudDevops: [String],
        aiMl: [String],
        tools: [String],
        soft: [String],
      },
      bullets: [String],
    },
    analysis: {
      source: { type: String, enum: ['ai', 'rules'], default: 'rules' },
      summary: String,
      domain: [String],
      seniority: String,
      strengths: [String],
      weaknesses: [String],
      improvements: [{ title: String, detail: String, priority: { type: String, enum: ['high', 'medium', 'low'] } }],
      projects: [{ name: String, stack: [String], highlights: [String] }],
      experience: [{ company: String, role: String, duration: String, highlights: [String] }],
      projectQuestions: [{ question: String, why: String }],
      overallScore: Number,
      scoreBreakdown: { content: Number, impact: Number, skills: Number, structure: Number },
    },
    roleMatches: [roleMatchSchema],
  },
  { timestamps: true },
);

resumeSchema.index({ user: 1, createdAt: -1 });

export const Resume = mongoose.model('Resume', resumeSchema);
