import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  question: String,
  answer: String,
  followUps: [String],
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  status: { type: String, enum: ['todo', 'attempted', 'solved'], default: 'todo' },
});

const topicSchema = new mongoose.Schema({
  name: String,
  category: String,
  priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  reason: String,
  completed: { type: Boolean, default: false },
  questions: [questionSchema],
});

const prepPlanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: String,
    role: String,
    company: String,
    interviewDate: Date,
    source: { type: String, enum: ['ai', 'rules'], default: 'rules' },
    topics: [topicSchema],
    weeklyPlan: [{ week: Number, focus: String, tasks: [String] }],
  },
  { timestamps: true },
);

prepPlanSchema.index({ user: 1, createdAt: -1 });

export const PrepPlan = mongoose.model('PrepPlan', prepPlanSchema);
