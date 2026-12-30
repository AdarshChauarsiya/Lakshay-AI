import { Router } from 'express';
import { z } from 'zod';
import { Resume } from '../models/Resume.js';
import { resumeUpload } from '../middleware/upload.js';
import { HttpError } from '../middleware/error.js';
import { extractText, normalize } from '../services/parser.js';
import { parseResume, scoreResume, matchRoles, rulesResumeNarrative } from '../services/intelligence.js';
import { aiResumeNarrative } from '../services/coach.js';

const router = Router();

async function analyse({ text, user, fileName, fileType, label }) {
  const parsed = parseResume(text);
  const wordCount = text.split(/\s+/).length;
  const score = scoreResume(parsed, wordCount);
  const roleMatches = matchRoles(parsed.skills, parsed.experienceYears);
  const narrative = (await aiResumeNarrative(text, parsed, roleMatches.slice(0, 3))) || rulesResumeNarrative(parsed, score, roleMatches[0]);

  const resume = await Resume.create({
    user: user._id,
    label: label || fileName?.replace(/\.(pdf|docx)$/i, '') || 'Pasted resume',
    fileName,
    fileType,
    rawText: text,
    wordCount,
    parsed,
    analysis: { ...narrative, overallScore: score.overall, scoreBreakdown: score.breakdown },
    roleMatches,
  });
  user.activeResume = resume._id;
  if (!user.experienceYears && parsed.experienceYears) user.experienceYears = parsed.experienceYears;
  await user.save();
  await user.recordActivity();
  return resume;
}

router.post('/upload', resumeUpload, async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Please attach a resume file');
  const { text, fileType } = await extractText(req.file);
  const resume = await analyse({ text, user: req.user, fileName: req.file.originalname, fileType, label: req.body.label });
  res.status(201).json({ resume });
});

router.post('/text', async (req, res) => {
  const { text, label } = z.object({ text: z.string().min(200, 'Paste at least 200 characters of resume text').max(30000), label: z.string().max(80).optional() }).parse(req.body);
  const resume = await analyse({ text: normalize(text), user: req.user, fileName: null, fileType: 'text', label });
  res.status(201).json({ resume });
});

router.get('/', async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id }).sort({ createdAt: -1 }).select('label fileName fileType createdAt analysis.overallScore').lean();
  res.json({ resumes, activeResume: req.user.activeResume });
});

router.get('/active', async (req, res) => {
  const resume = req.user.activeResume ? await Resume.findOne({ _id: req.user.activeResume, user: req.user._id }).lean() : null;
  res.json({ resume });
});

router.get('/:id', async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!resume) throw new HttpError(404, 'Resume not found');
  res.json({ resume });
});

router.post('/:id/activate', async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!resume) throw new HttpError(404, 'Resume not found');
  req.user.activeResume = resume._id;
  await req.user.save();
  res.json({ resume });
});

router.delete('/:id', async (req, res) => {
  const resume = await Resume.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!resume) throw new HttpError(404, 'Resume not found');
  if (req.user.activeResume?.equals(resume._id)) {
    const latest = await Resume.findOne({ user: req.user._id }).sort({ createdAt: -1 }).select('_id').lean();
    req.user.activeResume = latest?._id;
    await req.user.save();
  }
  res.status(204).end();
});

export default router;
