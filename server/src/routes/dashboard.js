import { Router } from 'express';
import { Resume } from '../models/Resume.js';
import { AtsReport } from '../models/AtsReport.js';
import { Application } from '../models/Application.js';
import { PrepPlan } from '../models/PrepPlan.js';
import { MockInterview } from '../models/MockInterview.js';
import { aiEnabled } from '../services/ai.js';

const router = Router();

router.get('/', async (req, res) => {
  const uid = req.user._id;
  const [resume, atsReports, applications, plans, interviews] = await Promise.all([
    req.user.activeResume ? Resume.findById(req.user.activeResume).select('label analysis.overallScore analysis.scoreBreakdown analysis.summary parsed.skills roleMatches').lean() : null,
    AtsReport.find({ user: uid }).sort({ createdAt: 1 }).select('score jobTitle company createdAt breakdown').lean(),
    Application.find({ user: uid }).select('status company role interviewDate updatedAt').lean(),
    PrepPlan.find({ user: uid }).select('topics.name topics.completed topics.questions.status').lean(),
    MockInterview.find({ user: uid, status: 'completed' }).sort({ createdAt: 1 }).select('type report.overall report.technical report.communication createdAt').lean(),
  ]);

  const questions = plans.flatMap((p) => p.topics.flatMap((t) => t.questions.map((q) => ({ status: q.status, topic: t.name }))));
  const topics = plans.flatMap((p) => p.topics);
  const solved = questions.filter((q) => q.status === 'solved').length;
  const attempted = questions.filter((q) => q.status !== 'todo').length;

  const topicStats = {};
  for (const q of questions) {
    const s = (topicStats[q.topic] ||= { topic: q.topic, total: 0, solved: 0 });
    s.total += 1;
    if (q.status === 'solved') s.solved += 1;
  }
  const topicProgress = Object.values(topicStats).map((s) => ({ ...s, pct: Math.round((s.solved / s.total) * 100) }));

  const pipeline = ['wishlist', 'applied', 'shortlisted', 'interview', 'offer', 'rejected'].map((status) => ({ status, count: applications.filter((a) => a.status === status).length }));
  const upcoming = applications.filter((a) => a.interviewDate && new Date(a.interviewDate) >= new Date(Date.now() - 86400000)).sort((a, b) => new Date(a.interviewDate) - new Date(b.interviewDate)).slice(0, 5);

  const mockAvg = interviews.length ? Math.round(interviews.reduce((s, i) => s + (i.report?.overall || 0), 0) / interviews.length) : null;
  const latestAts = atsReports.at(-1)?.score ?? null;
  const prepPct = questions.length ? Math.round((solved / questions.length) * 100) : 0;
  const parts = [resume?.analysis?.overallScore, latestAts, questions.length ? prepPct : null, mockAvg].filter((v) => v != null);
  const readiness = parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : 0;

  const nextInterviewDate = req.user.interviewDate || upcoming[0]?.interviewDate || null;

  res.json({
    aiEnabled: aiEnabled(),
    readiness,
    streak: req.user.streak,
    nextInterviewDate,
    resume: resume && {
      _id: resume._id,
      label: resume.label,
      score: resume.analysis?.overallScore,
      breakdown: resume.analysis?.scoreBreakdown,
      topRoles: resume.roleMatches?.slice(0, 4),
      skillsByCategory: resume.parsed?.skills,
      summary: resume.analysis?.summary,
    },
    ats: { latest: latestAts, history: atsReports.map((r) => ({ score: r.score, label: r.company || r.jobTitle || 'JD', date: r.createdAt })) },
    prep: { plans: plans.length, questions: questions.length, solved, attempted, topicsDone: topics.filter((t) => t.completed).length, topics: topics.length, topicProgress, weakTopics: topicProgress.filter((t) => t.total >= 2).sort((a, b) => a.pct - b.pct).slice(0, 3) },
    interviews: { count: interviews.length, average: mockAvg, history: interviews.map((i) => ({ date: i.createdAt, type: i.type, overall: i.report?.overall, technical: i.report?.technical, communication: i.report?.communication })) },
    applications: { total: applications.length, pipeline, upcoming },
  });
});

export default router;
