import { Router } from 'express';
import { z } from 'zod';
import { MockInterview } from '../models/MockInterview.js';
import { Resume } from '../models/Resume.js';
import { flattenSkills } from '../services/intelligence.js';
import { nextInterviewQuestion, evaluateAnswer, finalReport } from '../services/coach.js';
import { HttpError } from '../middleware/error.js';

const router = Router();

async function resumeSkills(user) {
  const resume = user.activeResume ? await Resume.findById(user.activeResume).select('parsed.skills').lean() : null;
  return resume ? flattenSkills(resume.parsed.skills) : [];
}

router.post('/', async (req, res) => {
  const body = z
    .object({
      type: z.enum(['technical', 'backend', 'frontend', 'dsa', 'system-design', 'hr']),
      role: z.string().max(100).optional().default('Software Engineer'),
      company: z.string().max(100).optional().default(''),
      totalQuestions: z.coerce.number().int().min(3).max(10).default(5),
    })
    .parse(req.body);
  const session = new MockInterview({ ...body, user: req.user._id });
  const question = await nextInterviewQuestion(session, await resumeSkills(req.user));
  session.turns.push({ question });
  await session.save();
  res.status(201).json({ session });
});

router.post('/:id/answer', async (req, res) => {
  const { answer } = z.object({ answer: z.string().trim().min(1, 'Type your answer first').max(5000) }).parse(req.body);
  const session = await MockInterview.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) throw new HttpError(404, 'Interview not found');
  if (session.status === 'completed') throw new HttpError(400, 'This interview is already completed');

  const turn = session.turns[session.turns.length - 1];
  turn.answer = answer;
  const isLast = session.turns.length >= session.totalQuestions;

  // The next question depends on the answer, not on its grade, so both LLM calls run in parallel.
  const [evaluation, nextQuestion] = await Promise.all([
    evaluateAnswer(session, turn.question, answer),
    isLast ? null : resumeSkills(req.user).then((skills) => nextInterviewQuestion(session, skills)),
  ]);
  turn.evaluation = evaluation;
  if (isLast) {
    session.status = 'completed';
    session.report = await finalReport(session);
  } else {
    session.turns.push({ question: nextQuestion });
  }
  session.markModified('turns');
  await Promise.all([session.save(), req.user.recordActivity()]);
  res.json({ session });
});

router.post('/:id/finish', async (req, res) => {
  const session = await MockInterview.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) throw new HttpError(404, 'Interview not found');
  if (session.status !== 'completed') {
    session.turns = session.turns.filter((t) => t.answer);
    if (!session.turns.length) {
      await session.deleteOne();
      return res.json({ session: null });
    }
    session.status = 'completed';
    session.report = await finalReport(session);
    await session.save();
  }
  res.json({ session });
});

router.get('/', async (req, res) => {
  const sessions = await MockInterview.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).select('type role company status report.overall totalQuestions createdAt').lean();
  res.json({ sessions });
});

router.get('/:id', async (req, res) => {
  const session = await MockInterview.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) throw new HttpError(404, 'Interview not found');
  res.json({ session });
});

export default router;
