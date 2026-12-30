import { Router } from 'express';
import { z } from 'zod';
import { Resume } from '../models/Resume.js';
import { AtsReport } from '../models/AtsReport.js';
import { HttpError } from '../middleware/error.js';
import { atsAnalyze } from '../services/intelligence.js';
import { aiAtsAdvice, rulesAtsAdvice } from '../services/coach.js';

const router = Router();

const schema = z.object({
  resumeId: z.string().optional(),
  jobTitle: z.string().max(120).optional().default(''),
  company: z.string().max(120).optional().default(''),
  jobDescription: z.string().min(150, 'Paste the full job description (at least 150 characters)').max(20000),
});

router.post('/analyze', async (req, res) => {
  const body = schema.parse(req.body);
  const resumeId = body.resumeId || req.user.activeResume;
  if (!resumeId) throw new HttpError(400, 'Upload a resume first in Resume Analyzer');
  const resume = await Resume.findOne({ _id: resumeId, user: req.user._id }).select('+rawText');
  if (!resume) throw new HttpError(404, 'Resume not found');

  const ats = atsAnalyze({ resumeText: resume.rawText, parsed: resume.parsed, jd: body.jobDescription });
  const ai = await aiAtsAdvice({ jd: body.jobDescription, ats, bullets: resume.parsed.bullets });
  const advice = ai?.recommendations?.length ? ai : rulesAtsAdvice(ats);

  const report = await AtsReport.create({
    user: req.user._id,
    resume: resume._id,
    jobTitle: body.jobTitle,
    company: body.company,
    jobDescription: body.jobDescription,
    ...ats,
    weakBullets: advice.weakBullets?.length ? advice.weakBullets : ats.weakBullets,
    recommendations: advice.recommendations,
    aiSource: ai?.recommendations?.length ? 'ai' : 'rules',
  });
  res.status(201).json({ report });
});

router.get('/history', async (req, res) => {
  const reports = await AtsReport.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30).select('jobTitle company score createdAt').lean();
  res.json({ reports });
});

router.get('/:id', async (req, res) => {
  const report = await AtsReport.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!report) throw new HttpError(404, 'Report not found');
  res.json({ report });
});

export default router;
