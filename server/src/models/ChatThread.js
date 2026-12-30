import mongoose from 'mongoose';

const chatThreadSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: 'New conversation' },
    messages: [
      {
        role: { type: String, enum: ['user', 'assistant'] },
        content: String,
        at: { type: Date, default: Date.now },
        _id: false,
      },
    ],
  },
  { timestamps: true },
);

chatThreadSchema.index({ user: 1, updatedAt: -1 });

export const ChatThread = mongoose.model('ChatThread', chatThreadSchema);
