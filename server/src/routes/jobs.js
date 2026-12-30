import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Resume } from '../models/Resume.js';
import { extractSkills, flattenSkills } from '../services/intelligence.js';
import { HttpError } from '../middleware/error.js';

const router = Router();
const cache = new Map(); // key -> { at, data } ; 10 min TTL to respect API quotas
const TTL = 10 * 60 * 1000;

router.get('/status', (_req, res) => res.json({ enabled: Boolean(env.adzunaId && env.adzunaKey), provider: 'Adzuna' }));

router.get('/search', async (req, res) => {
  if (!env.adzunaId || !env.adzunaKey) throw new HttpError(503, 'Job search is not configured. Add ADZUNA_APP_ID and ADZUNA_APP_KEY to server/.env');
  const q = z
    .object({ what: z.string().max(100).default('software engineer'), where: z.string().max(100).optional().default(''), page: z.coerce.number().int().min(1).max(20).default(1), maxDaysOld: z.coerce.number().int().min(1).max(60).optional() })
    .parse(req.query);

  const key = JSON.stringify(q);
  let data = cache.get(key)?.at > Date.now() - TTL ? cache.get(key).data : null;
  if (!data) {
    const params = new URLSearchParams({ app_id: env.adzunaId, app_key: env.adzunaKey, what: q.what, results_per_page: '20', 'content-type': 'application/json' });
    if (q.where) params.set('where', q.where);
    if (q.maxDaysOld) params.set('max_days_old', String(q.maxDaysOld));
    const r = await fetch(`https://api.adzuna.com/v1/api/jobs/${env.adzunaCountry}/search/${q.page}?${params}`);
    if (!r.ok) throw new HttpError(502, `Job provider error (${r.status})`);
    data = await r.json();
    cache.set(key, { at: Date.now(), data });
  }

  const resume = req.user.activeResume ? await Resume.findById(req.user.activeResume).select('parsed.skills') : null;
  const have = new Set(resume ? flattenSkills(resume.parsed.skills) : []);
  const retrievedAt = new Date(cache.get(key).at).toISOString();

  const jobs = (data.results || []).map((j) => {
    const required = flattenSkills(extractSkills(`${j.title} ${j.description}`));
    const matched = required.filter((s) => have.has(s));
    return {
      id: j.id,
      title: j.title?.replace(/<[^>]+>/g, ''),
      company: j.company?.display_name,
      location: j.location?.display_name,
      description: j.description?.replace(/<[^>]+>/g, ''),
      url: j.redirect_url,
      postedAt: j.created,
      salaryMin: j.salary_min,
      salaryMax: j.salary_max,
      salaryPredicted: j.salary_is_predicted === '1',
      contractTime: j.contract_time,
      requiredSkills: required,
      matchedSkills: matched,
      missingSkills: required.filter((s) => !have.has(s)),
      matchScore: resume && required.length ? Math.round((matched.length / required.length) * 100) : null,
      source: 'Adzuna',
      retrievedAt,
    };
  });
  res.json({ jobs, total: data.count || 0, page: q.page });
});

export default router;
