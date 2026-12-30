import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';

const router = Router();

const profileSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    headline: z.string().max(120),
    experienceYears: z.coerce.number().min(0).max(50),
    education: z.string().max(200),
    currentRole: z.string().max(80),
    targetRoles: z.array(z.string().max(60)).max(5),
    preferredLocations: z.array(z.string().max(60)).max(8),
    targetSalaryLpa: z.coerce.number().min(0).max(500).nullable(),
    noticePeriodDays: z.coerce.number().min(0).max(180).nullable(),
    interviewDate: z.coerce.date().nullable(),
  })
  .partial();

router.patch('/me', validate(profileSchema), async (req, res) => {
  Object.assign(req.user, req.body);
  await req.user.save();
  res.json({ user: req.user });
});

export default router;
