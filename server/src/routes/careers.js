import { Router } from 'express';
import { Resume } from '../models/Resume.js';
import { ROLES, ROLE_BY_ID } from '../data/roles.js';
import { flattenSkills } from '../services/intelligence.js';
import { HttpError } from '../middleware/error.js';

const router = Router();

router.get('/roles', (_req, res) => {
  res.json({ roles: ROLES.map(({ id, title, icon, core, bonus, salaryLpa }) => ({ id, title, icon, core, bonus, salaryLpa })) });
});

router.get('/recommendations', async (req, res) => {
  const resume = req.user.activeResume ? await Resume.findById(req.user.activeResume).select('parsed.skills roleMatches').lean() : null;
  if (!resume) return res.json({ recommendations: [], skills: [] });
  const recommendations = resume.roleMatches.map((m) => {
    const role = ROLE_BY_ID[m.roleId];
    return { ...m, icon: role?.icon, salaryLpa: role?.salaryLpa, roadmap: role?.roadmap, core: role?.core };
  });
  res.json({ recommendations, skills: flattenSkills(resume.parsed.skills), skillsByCategory: resume.parsed.skills, resumeId: resume._id });
});

router.get('/skill-gap/:roleId', async (req, res) => {
  const role = ROLE_BY_ID[req.params.roleId];
  if (!role) throw new HttpError(404, 'Unknown role');
  const resume = req.user.activeResume ? await Resume.findById(req.user.activeResume).select('parsed.skills').lean() : null;
  const have = new Set(resume ? flattenSkills(resume.parsed.skills) : []);
  const rows = [
    ...role.core.map((s) => ({ skill: s, importance: 'core', have: have.has(s) })),
    ...role.bonus.map((s) => ({ skill: s, importance: 'bonus', have: have.has(s) })),
  ];
  res.json({ role: { id: role.id, title: role.title, roadmap: role.roadmap }, rows });
});

export default router;
