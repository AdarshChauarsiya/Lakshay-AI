import { Router } from 'express';
import { z } from 'zod';
import { ChatThread } from '../models/ChatThread.js';
import { Resume } from '../models/Resume.js';
import { assistantReply } from '../services/coach.js';
import { HttpError } from '../middleware/error.js';

const router = Router();

router.get('/threads', async (req, res) => {
  const threads = await ChatThread.find({ user: req.user._id }).sort({ updatedAt: -1 }).limit(100).select('title updatedAt').lean();
  res.json({ threads });
});

router.get('/threads/:id', async (req, res) => {
  const thread = await ChatThread.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!thread) throw new HttpError(404, 'Conversation not found');
  res.json({ thread });
});

router.delete('/threads/:id', async (req, res) => {
  await ChatThread.deleteOne({ _id: req.params.id, user: req.user._id });
  res.status(204).end();
});

router.post('/chat', async (req, res) => {
  const { threadId, message } = z.object({ threadId: z.string().optional(), message: z.string().trim().min(1).max(4000) }).parse(req.body);
  let thread = threadId ? await ChatThread.findOne({ _id: threadId, user: req.user._id }) : null;
  if (threadId && !thread) throw new HttpError(404, 'Conversation not found');
  if (!thread) thread = new ChatThread({ user: req.user._id, title: message.slice(0, 60) });

  const resume = req.user.activeResume ? await Resume.findById(req.user.activeResume).select('parsed.skills roleMatches analysis.weaknesses analysis.improvements').lean() : null;
  const reply = await assistantReply({ user: req.user, resume, history: thread.messages, message });
  thread.messages.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
  await thread.save();
  res.json({ thread });
});

export default router;
