import { Router } from 'express';
import { z } from 'zod';
import { Application, APPLICATION_STATUSES } from '../models/Application.js';
import { HttpError } from '../middleware/error.js';

const router = Router();

const base = z.object({
  company: z.string().trim().min(1, 'Company is required').max(120),
  role: z.string().trim().min(1, 'Role is required').max(120),
  status: z.enum(APPLICATION_STATUSES).default('applied'),
  location: z.string().max(120).optional(),
  salary: z.string().max(60).optional(),
  jobUrl: z.union([z.url(), z.literal('')]).optional(),
  jobDescription: z.string().max(20000).optional(),
  recruiter: z.object({ name: z.string().max(80).optional(), email: z.string().max(120).optional(), phone: z.string().max(30).optional() }).optional(),
  interviewDate: z.coerce.date().nullable().optional(),
  notes: z.string().max(5000).optional(),
});

router.get('/', async (req, res) => {
  const applications = await Application.find({ user: req.user._id }).sort({ updatedAt: -1 }).select('-jobDescription').lean();
  res.json({ applications });
});

router.get('/:id', async (req, res) => {
  const application = await Application.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!application) throw new HttpError(404, 'Application not found');
  res.json({ application });
});

router.post('/', async (req, res) => {
  const body = base.parse(req.body);
  const application = await Application.create({ ...body, user: req.user._id, history: [{ status: body.status }] });
  res.status(201).json({ application });
});

router.patch('/:id', async (req, res) => {
  const body = base.partial().parse(req.body);
  const application = await Application.findOne({ _id: req.params.id, user: req.user._id });
  if (!application) throw new HttpError(404, 'Application not found');
  if (body.status && body.status !== application.status) application.history.push({ status: body.status });
  Object.assign(application, body);
  await application.save();
  const { jobDescription: _jd, ...rest } = application.toObject();
  res.json({ application: rest });
});

router.delete('/:id', async (req, res) => {
  const result = await Application.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!result.deletedCount) throw new HttpError(404, 'Application not found');
  res.status(204).end();
});

export default router;
