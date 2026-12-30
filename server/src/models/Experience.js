import mongoose from 'mongoose';

// Community-submitted interview experiences (data label: "community-reported").
const experienceSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: String, required: true, trim: true, index: true },
    role: { type: String, required: true, trim: true },
    experienceLevel: { type: String, enum: ['intern', '0-1', '1-3', '3-5', '5+'], default: '0-1' },
    outcome: { type: String, enum: ['selected', 'rejected', 'pending', 'withdrew'], default: 'pending' },
    difficulty: { type: Number, min: 1, max: 5, default: 3 },
    interviewedAt: Date,
    rounds: [{ name: String, type: { type: String }, questions: [String], notes: String, _id: false }],
    tips: String,
    topics: [String],
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    reports: [{ user: mongoose.Schema.Types.ObjectId, reason: String, _id: false }],
    sourceType: { type: String, enum: ['community', 'source-backed'], default: 'community' },
    sourceUrl: String,
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true },
);

experienceSchema.index({ createdAt: -1 });
experienceSchema.index({ isSample: 1 });

export const Experience = mongoose.model('Experience', experienceSchema);
