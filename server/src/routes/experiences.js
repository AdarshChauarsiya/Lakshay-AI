import { Router } from 'express';
import { z } from 'zod';
import { Experience } from '../models/Experience.js';
import { HttpError } from '../middleware/error.js';

const router = Router();
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createSchema = z.object({
  company: z.string().trim().min(2).max(80),
  role: z.string().trim().min(2).max(100),
  experienceLevel: z.enum(['intern', '0-1', '1-3', '3-5', '5+']),
  outcome: z.enum(['selected', 'rejected', 'pending', 'withdrew']),
  difficulty: z.coerce.number().int().min(1).max(5),
  interviewedAt: z.coerce.date().optional(),
  rounds: z.array(z.object({ name: z.string().max(80), type: z.string().max(40).optional(), questions: z.array(z.string().max(500)).max(20).default([]), notes: z.string().max(2000).optional() })).min(1, 'Add at least one round').max(10),
  tips: z.string().max(3000).optional(),
  topics: z.array(z.string().max(40)).max(15).default([]),
});

const present = (e, userId) => ({
  ...e,
  upvoteCount: e.upvotes?.length || 0,
  upvoted: e.upvotes?.some((u) => u.equals(userId)) || false,
  reportCount: e.reports?.length || 0,
  author: e.author?.name ? { name: e.author.name } : undefined,
  upvotes: undefined,
  reports: undefined,
  dataLabel: e.isSample ? 'Sample data' : e.sourceType === 'source-backed' ? 'Source-backed' : 'Community-reported',
});

router.get('/', async (req, res) => {
  const { company, role, level, sort = 'recent' } = req.query;
  const filter = {};
  if (company) filter.company = new RegExp(`^${escape(String(company))}`, 'i');
  if (role) filter.role = new RegExp(escape(String(role)), 'i');
  if (level) filter.experienceLevel = level;
  const items = await Experience.find(filter).sort({ createdAt: -1 }).limit(100).populate('author', 'name').lean();
  const out = items.map((e) => present(e, req.user._id));
  if (sort === 'top') out.sort((a, b) => b.upvoteCount - a.upvoteCount);
  res.json({ experiences: out });
});

// Company intelligence aggregated from experiences.
router.get('/companies', async (_req, res) => {
  const companies = await Experience.aggregate([
    { $group: { _id: { $toLower: '$company' }, name: { $first: '$company' }, count: { $sum: 1 }, avgDifficulty: { $avg: '$difficulty' }, roles: { $addToSet: '$role' }, latest: { $max: '$createdAt' }, selected: { $sum: { $cond: [{ $eq: ['$outcome', 'selected'] }, 1, 0] } } } },
    { $sort: { count: -1 } },
    { $limit: 60 },
  ]);
  res.json({ companies: companies.map((c) => ({ ...c, avgDifficulty: Math.round(c.avgDifficulty * 10) / 10 })) });
});

router.get('/companies/:name', async (req, res) => {
  const items = await Experience.find({ company: new RegExp(`^${escape(req.params.name)}$`, 'i') }).sort({ createdAt: -1 }).populate('author', 'name').lean();
  if (!items.length) throw new HttpError(404, 'No experiences for this company yet');
  const topicCounts = {};
  const roundCounts = {};
  const questions = [];
  for (const e of items) {
    e.topics.forEach((t) => (topicCounts[t] = (topicCounts[t] || 0) + 1));
    e.rounds.forEach((r) => {
      roundCounts[r.name] = (roundCounts[r.name] || 0) + 1;
      r.questions.forEach((q) => questions.push({ question: q, round: r.name, role: e.role, reportedAt: e.createdAt, dataLabel: e.isSample ? 'Sample data' : e.sourceType === 'source-backed' ? 'Source-backed' : 'Community-reported', sourceUrl: e.sourceUrl }));
    });
  }
  const byDifficulty = [1, 2, 3, 4, 5].map((d) => ({ difficulty: d, count: items.filter((e) => e.difficulty === d).length }));
  res.json({
    company: items[0].company,
    total: items.length,
    avgDifficulty: Math.round((items.reduce((s, e) => s + e.difficulty, 0) / items.length) * 10) / 10,
    selectionRate: Math.round((items.filter((e) => e.outcome === 'selected').length / items.length) * 100),
    topics: Object.entries(topicCounts).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
    rounds: Object.entries(roundCounts).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
    byDifficulty,
    questions: questions.slice(0, 60),
    experiences: items.map((e) => present(e, req.user._id)),
  });
});

router.post('/', async (req, res) => {
  const body = createSchema.parse(req.body);
  const exp = await Experience.create({ ...body, author: req.user._id });
  res.status(201).json({ experience: exp });
});

router.post('/:id/upvote', async (req, res) => {
  const exp = await Experience.findById(req.params.id);
  if (!exp) throw new HttpError(404, 'Experience not found');
  const idx = exp.upvotes.findIndex((u) => u.equals(req.user._id));
  if (idx >= 0) exp.upvotes.splice(idx, 1);
  else exp.upvotes.push(req.user._id);
  await exp.save();
  res.json({ upvoteCount: exp.upvotes.length, upvoted: idx < 0 });
});

router.post('/:id/report', async (req, res) => {
  const { reason } = z.object({ reason: z.string().min(3).max(500) }).parse(req.body);
  const exp = await Experience.findById(req.params.id);
  if (!exp) throw new HttpError(404, 'Experience not found');
  if (!exp.reports.some((r) => r.user?.equals(req.user._id))) exp.reports.push({ user: req.user._id, reason });
  await exp.save();
  res.json({ ok: true });
});

export default router;
