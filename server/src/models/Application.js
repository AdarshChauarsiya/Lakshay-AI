import mongoose from 'mongoose';

export const APPLICATION_STATUSES = ['wishlist', 'applied', 'shortlisted', 'interview', 'offer', 'rejected'];

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'applied' },
    location: String,
    salary: String,
    jobUrl: String,
    jobDescription: String,
    recruiter: { name: String, email: String, phone: String },
    interviewDate: Date,
    notes: String,
    prepPlan: { type: mongoose.Schema.Types.ObjectId, ref: 'PrepPlan' },
    history: [{ status: String, at: { type: Date, default: Date.now }, _id: false }],
  },
  { timestamps: true },
);

applicationSchema.index({ user: 1, updatedAt: -1 });

export const Application = mongoose.model('Application', applicationSchema);
