import mongoose from 'mongoose';

const turnSchema = new mongoose.Schema(
  {
    question: String,
    answer: String,
    evaluation: {
      score: Number,
      technical: Number,
      communication: Number,
      feedback: String,
      mistakes: [String],
      improvedAnswer: String,
    },
  },
  { _id: false },
);

const mockInterviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['technical', 'backend', 'frontend', 'dsa', 'system-design', 'hr'], required: true },
    role: String,
    company: String,
    totalQuestions: { type: Number, default: 5 },
    status: { type: String, enum: ['in-progress', 'completed'], default: 'in-progress' },
    turns: [turnSchema],
    report: {
      overall: Number,
      technical: Number,
      communication: Number,
      strengths: [String],
      improvements: [String],
      verdict: String,
    },
  },
  { timestamps: true },
);

mockInterviewSchema.index({ user: 1, createdAt: -1 });
mockInterviewSchema.index({ user: 1, status: 1, createdAt: 1 });

export const MockInterview = mongoose.model('MockInterview', mockInterviewSchema);
