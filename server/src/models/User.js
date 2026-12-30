import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    headline: { type: String, default: '' },
    experienceYears: { type: Number, default: 0 },
    education: { type: String, default: '' },
    currentRole: { type: String, default: '' },
    targetRoles: [{ type: String }],
    preferredLocations: [{ type: String }],
    targetSalaryLpa: { type: Number },
    noticePeriodDays: { type: Number },
    interviewDate: { type: Date },
    activeResume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' },
    streak: {
      current: { type: Number, default: 0 },
      best: { type: Number, default: 0 },
      lastActiveDay: { type: String },
    },
  },
  { timestamps: true },
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

const localDay = (d) => d.toLocaleDateString('en-CA'); // YYYY-MM-DD in server's local timezone

/** Records daily activity. Writes at most once per user per day (no-op otherwise). */
userSchema.methods.recordActivity = async function recordActivity() {
  const today = localDay(new Date());
  const last = this.streak?.lastActiveDay;
  if (last === today) return;
  const yesterday = localDay(new Date(Date.now() - 86400000));
  const current = last === yesterday ? (this.streak?.current || 0) + 1 : 1;
  const streak = { current, best: Math.max(this.streak?.best || 0, current), lastActiveDay: today };
  this.set('streak', streak);
  // Atomic, guarded update: concurrent requests on the same day can't double-increment.
  await this.constructor.updateOne({ _id: this._id, 'streak.lastActiveDay': { $ne: today } }, { $set: { streak } });
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
