import { Router } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { User } from '../models/User.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError } from '../middleware/error.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.email('Enter a valid email').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});
const loginSchema = z.object({ email: z.email('Enter a valid email').toLowerCase(), password: z.string().min(1, 'Password is required') });

router.post('/register', limiter, validate(registerSchema), async (req, res) => {
  if (await User.exists({ email: req.body.email })) throw new HttpError(409, 'An account with this email already exists');
  const user = await User.create(req.body);
  res.status(201).json({ token: signToken(user._id), user });
});

router.post('/login', limiter, validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) throw new HttpError(401, 'Invalid email or password');
  await user.recordActivity();
  res.json({ token: signToken(user._id), user });
});

router.get('/me', requireAuth, async (req, res) => {
  await req.user.recordActivity();
  res.json({ user: req.user });
});

export default router;
