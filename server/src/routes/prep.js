import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { PrepPlan } from '../models/PrepPlan.js';
import { Resume } from '../models/Resume.js';
import { Application } from '../models/Application.js';
import { ROLE_BY_ID } from '../data/roles.js';
import { flattenSkills } from '../services/intelligence.js';
import { buildPrepPlan } from '../services/coach.js';
import { HttpError } from '../middleware/error.js';

const router = Router();

const createSchema = z.object({
  roleId: z.string().refine((id) => ROLE_BY_ID[id], 'Unknown role'),
  company: z.string().max(120).optional().default(''),
  interviewDate: z.coerce.date().optional(),
  weeks: z.coerce.number().int().min(1).max(8).default(4),
  jobDescription: z.string().max(10000).optional().default(''),
  applicationId: z.string().optional(),
});

router.post('/', async (req, res) => {
  const body = createSchema.parse(req.body);
  const role = ROLE_BY_ID[body.roleId];
  const resume = req.user.activeResume ? await Resume.findById(req.user.activeResume).select('parsed.skills roleMatches').lean() : null;
  const skills = resume ? flattenSkills(resume.parsed.skills) : [];
  const match = resume?.roleMatches.find((m) => m.roleId === role.id);

  const plan = await buildPrepPlan({ roleId: role.id, roleTitle: role.title, company: body.company, skills, missingSkills: match?.missingSkills || [], weeks: body.weeks, jobDescription: body.jobDescription });
  const doc = await PrepPlan.create({
    user: req.user._id,
    title: `${role.title}${body.company ? ` @ ${body.company}` : ''}`,
    role: role.title,
    company: body.company,
    interviewDate: body.interviewDate,
    ...plan,
  });
  if (body.applicationId) await Application.updateOne({ _id: body.applicationId, user: req.user._id }, { prepPlan: doc._id });
  res.status(201).json({ plan: doc });
});

router.get('/', async (req, res) => {
  const plans = await PrepPlan.find({ user: req.user._id }).sort({ createdAt: -1 }).select('title role company interviewDate source createdAt topics.completed topics.questions.status').lean();
  res.json({
    plans: plans.map(({ topics, ...p }) => {
      const qs = topics.flatMap((t) => t.questions);
      return { ...p, topicCount: topics.length, topicsDone: topics.filter((t) => t.completed).length, questionCount: qs.length, solved: qs.filter((q) => q.status === 'solved').length };
    }),
  });
});

router.get('/:id', async (req, res) => {
  const plan = await PrepPlan.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!plan) throw new HttpError(404, 'Plan not found');
  res.json({ plan });
});

router.patch('/:id/topics/:topicId', async (req, res) => {
  const { completed } = z.object({ completed: z.boolean() }).parse(req.body);
  const r = await PrepPlan.updateOne({ _id: req.params.id, user: req.user._id, 'topics._id': req.params.topicId }, { $set: { 'topics.$.completed': completed } });
  if (!r.matchedCount) throw new HttpError(404, 'Topic not found');
  await req.user.recordActivity();
  res.json({ topicId: req.params.topicId, completed });
});

router.patch('/:id/topics/:topicId/questions/:qId', async (req, res) => {
  const { status } = z.object({ status: z.enum(['todo', 'attempted', 'solved']) }).parse(req.body);
  const r = await PrepPlan.updateOne(
    { _id: req.params.id, user: req.user._id },
    { $set: { 'topics.$[t].questions.$[q].status': status } },
    { arrayFilters: [{ 't._id': new mongoose.Types.ObjectId(req.params.topicId) }, { 'q._id': new mongoose.Types.ObjectId(req.params.qId) }] },
  );
  if (!r.modifiedCount && !r.matchedCount) throw new HttpError(404, 'Question not found');
  await req.user.recordActivity();
  res.json({ topicId: req.params.topicId, questionId: req.params.qId, status });
});

router.delete('/:id', async (req, res) => {
  await PrepPlan.deleteOne({ _id: req.params.id, user: req.user._id });
  res.status(204).end();
});

export default router;
