// AI-powered narrative layer. Every function has a rule-based fallback so the
// product keeps working (with less depth) without a GROQ_API_KEY.
import { z } from 'zod';
import { aiJSON, aiChat } from './ai.js';
import { flattenSkills } from './intelligence.js';
import { QUESTION_BANK, ROLE_TOPICS } from '../data/questionBank.js';
import { ROLES } from '../data/roles.js';
import { STOPWORDS } from '../data/skills.js';

const GENERIC = new Set(['before', 'after', 'because', 'which', 'without', 'instead', 'whole', 'thousands', 'example', 'typically', 'through', 'better', 'faster', 'cheap', 'every', 'request', 'requests', 'another', 'between', 'single', 'others']);

const str = z.string().catch('');
const strArr = z.array(z.string()).catch([]);
const priority = z.enum(['high', 'medium', 'low']).catch('medium');
const difficulty = z.enum(['easy', 'medium', 'hard']).catch('medium');
const score10 = z.coerce.number().min(0).max(10).catch(5);

// ---------- Resume analysis ----------
const resumeSchema = z.object({
  summary: str,
  domain: strArr,
  seniority: str,
  strengths: strArr,
  weaknesses: strArr,
  improvements: z.array(z.object({ title: str, detail: str, priority })).catch([]),
  projects: z.array(z.object({ name: str, stack: strArr, highlights: strArr })).catch([]),
  experience: z.array(z.object({ company: str, role: str, duration: str, highlights: strArr })).catch([]),
  projectQuestions: z.array(z.object({ question: str, why: str })).catch([]),
});

export async function aiResumeNarrative(text, parsed, topRoles) {
  const result = await aiJSON({
    schema: resumeSchema,
    system: 'You are a senior technical recruiter and engineering hiring manager in India. Analyse resumes honestly and specifically. Never invent facts not present in the resume.',
    user: `Analyse this resume.

Detected skills: ${flattenSkills(parsed.skills).join(', ')}
Estimated experience: ${parsed.experienceYears} years
Best matching roles (computed): ${topRoles.map((r) => `${r.title} ${r.score}%`).join('; ')}

Return JSON with keys:
summary (3-sentence professional summary written in third person),
domain (array of domain expertise areas),
seniority ("Entry-level" | "Mid-level" | "Senior"),
strengths (4-6 specific strings), weaknesses (3-5 specific strings),
improvements (array of {title, detail, priority: high|medium|low}, 4-6 items, concrete and actionable),
projects (array of {name, stack[], highlights[]} extracted from the resume),
experience (array of {company, role, duration, highlights[]} extracted from the resume),
projectQuestions (6-8 deep interview questions about THEIR specific projects/experience, each {question, why}).

RESUME:
"""${text.slice(0, 12000)}"""`,
    maxTokens: 3000,
  });
  return result ? { ...result, source: 'ai' } : null;
}

// ---------- ATS recommendations ----------
const atsSchema = z.object({
  weakBullets: z.array(z.object({ original: str, issue: str, rewrite: str })).catch([]),
  recommendations: z.array(z.object({ title: str, detail: str, priority })).catch([]),
});

export async function aiAtsAdvice({ jd, ats, bullets }) {
  return aiJSON({
    schema: atsSchema,
    system: 'You are an ATS optimisation expert. Rewrite resume bullets truthfully: improve phrasing and structure, and use placeholders like [X%] where a metric is needed instead of inventing numbers.',
    user: `Job description:
"""${jd.slice(0, 6000)}"""

Computed analysis: ATS score ${ats.score}. Missing skills: ${ats.missingSkills.join(', ') || 'none'}. Missing keywords: ${ats.missingKeywords.join(', ') || 'none'}.

Candidate bullets that need work:
${(ats.weakBullets.length ? ats.weakBullets.map((b) => b.original) : bullets.slice(0, 6)).map((b, i) => `${i + 1}. ${b}`).join('\n')}

Return JSON: {
 "weakBullets": [{ "original", "issue", "rewrite" }]  // rewrite each bullet above, job-targeted, starting with a strong action verb
 "recommendations": [{ "title", "detail", "priority": "high|medium|low" }] // 5-7 job-specific recommendations
}`,
    maxTokens: 2500,
  });
}

export function rulesAtsAdvice(ats) {
  const recs = [];
  if (ats.missingSkills.length) recs.push({ title: 'Add missing required skills (only if you have them)', detail: `The JD asks for ${ats.missingSkills.slice(0, 6).join(', ')}. Mention them in your Skills section and show usage in a project bullet.`, priority: 'high' });
  if (ats.missingKeywords.length) recs.push({ title: 'Mirror the JD language', detail: `Weave in terms like: ${ats.missingKeywords.slice(0, 8).join(', ')}.`, priority: 'medium' });
  if (ats.breakdown.impact < 60) recs.push({ title: 'Quantify achievements', detail: 'Use the formula: Action verb + what you built + measurable result.', priority: 'high' });
  ats.formattingIssues.forEach((f) => recs.push({ title: 'Fix formatting', detail: f, priority: 'medium' }));
  recs.push({ title: 'Tailor your summary', detail: 'Rewrite your top 2–3 lines to match this role title and its top 3 requirements.', priority: 'low' });
  return {
    recommendations: recs,
    weakBullets: ats.weakBullets.map((b) => ({ ...b, rewrite: `${pickVerb(b.original)} ${lowerFirst(stripWeak(b.original))}, resulting in [measurable outcome, e.g. 30% faster].` })),
  };
}

const stripWeak = (s) => s.replace(/^(responsible for|worked on|helped( to)?|involved in|assisted( in| with)?|participated in)\s+/i, '').replace(/\.$/, '');
const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const pickVerb = (s) => (/api|backend|server|service/i.test(s) ? 'Engineered' : /ui|frontend|page|component/i.test(s) ? 'Built' : /test/i.test(s) ? 'Automated' : 'Delivered');

// ---------- Preparation plan ----------
const planSchema = z.object({
  topics: z
    .array(
      z.object({
        name: str,
        category: str,
        priority,
        reason: str,
        questions: z.array(z.object({ question: str, answer: str, followUps: strArr, difficulty })).catch([]),
      }),
    )
    .catch([]),
  weeklyPlan: z.array(z.object({ week: z.coerce.number().catch(1), focus: str, tasks: strArr })).catch([]),
});

export async function buildPrepPlan({ roleId, roleTitle, company, skills, missingSkills = [], weeks = 4, jobDescription = '' }) {
  const ai = await aiJSON({
    schema: planSchema,
    system: 'You are an expert interview coach for software engineering roles in India. Produce practical, prioritised preparation plans with accurate technical answers. These are AI-predicted preparation suggestions, not leaked questions.',
    user: `Create an interview preparation plan.
Role: ${roleTitle}${company ? `\nCompany: ${company}` : ''}
Candidate skills: ${skills.join(', ') || 'unknown'}
Skill gaps: ${missingSkills.join(', ') || 'none identified'}
${jobDescription ? `Job description:\n"""${jobDescription.slice(0, 3000)}"""` : ''}

Return JSON: {
 "topics": [ { "name", "category", "priority": "high|medium|low", "reason" (why it matters for this candidate),
   "questions": [ { "question", "answer" (clear, correct, 3-6 sentences), "followUps": [2 strings], "difficulty": "easy|medium|hard" } ] (4 per topic) } ] (7-9 topics incl. DSA, core tech, system design, project-based, HR${company ? ', company-specific' : ''}),
 "weeklyPlan": [ { "week": n, "focus", "tasks": [4-6 strings] } ] (${weeks} weeks)
}`,
    maxTokens: 6000,
    temperature: 0.4,
  });
  if (ai?.topics?.length) return { ...ai, source: 'ai' };

  const topicNames = ROLE_TOPICS[roleId] || ROLE_TOPICS['backend-sde1'];
  const topics = topicNames.map((name, i) => ({
    name,
    category: QUESTION_BANK[name].category,
    priority: i < 3 ? 'high' : i < 6 ? 'medium' : 'low',
    reason: i < 3 ? `Core focus area for ${roleTitle} interviews.` : `Commonly tested for ${roleTitle}.`,
    questions: QUESTION_BANK[name].questions.map((q) => ({ question: q.q, answer: q.a, followUps: q.f, difficulty: q.d })),
  }));
  const chunk = Math.ceil(topics.length / weeks);
  const weeklyPlan = Array.from({ length: weeks }, (_, w) => {
    const slice = topics.slice(w * chunk, (w + 1) * chunk);
    return {
      week: w + 1,
      focus: slice.map((t) => t.name).join(' + ') || 'Mock interviews & revision',
      tasks: [
        ...slice.map((t) => `Revise ${t.name} and answer all its questions`),
        'Solve 10 DSA problems (mix of easy/medium)',
        w === weeks - 1 ? 'Take 2 full mock interviews on लक्ष्यAI' : 'Take 1 mock interview on लक्ष्यAI',
      ],
    };
  });
  return { topics, weeklyPlan, source: 'rules' };
}

// ---------- Mock interview ----------
const nextQSchema = z.object({ question: z.string().min(5) });
const evalSchema = z.object({
  score: score10,
  technical: score10,
  communication: score10,
  feedback: str,
  mistakes: strArr,
  improvedAnswer: str,
});
const reportSchema = z.object({ strengths: strArr, improvements: strArr, verdict: str });

const TYPE_TO_TOPICS = {
  technical: ['JavaScript Fundamentals', 'Node.js & Express', 'Databases (MongoDB & SQL)', 'OOP & SOLID'],
  backend: ['Node.js & Express', 'Databases (MongoDB & SQL)', 'System Design'],
  frontend: ['JavaScript Fundamentals', 'React Fundamentals'],
  dsa: ['Data Structures & Algorithms'],
  'system-design': ['System Design'],
  hr: ['HR & Behavioural'],
};

export async function nextInterviewQuestion(session, resumeSkills = []) {
  const history = session.turns.map((t, i) => `Q${i + 1}: ${t.question}\nA${i + 1}: ${t.answer || '(no answer)'}`).join('\n\n');
  const ai = await aiJSON({
    schema: nextQSchema,
    system: `You are a friendly but rigorous ${session.type} interviewer${session.company ? ` at ${session.company}` : ''} hiring for ${session.role || 'a software engineer'}. Ask ONE question at a time. If the last answer was shallow or wrong, ask a probing follow-up on it; otherwise move to a new topic. Vary difficulty progressively.`,
    user: `Candidate skills: ${resumeSkills.join(', ') || 'unknown'}.
Question ${session.turns.length + 1} of ${session.totalQuestions}.
${history ? `Conversation so far:\n${history}` : 'This is the first question — start with a warm-up appropriate to the interview type.'}

Return JSON: { "question": string }`,
    temperature: 0.7,
    maxTokens: 400,
    cacheable: false,
  });
  if (ai) return ai.question;
  const pool = (TYPE_TO_TOPICS[session.type] || TYPE_TO_TOPICS.technical).flatMap((t) => QUESTION_BANK[t].questions.map((q) => q.q));
  const asked = new Set(session.turns.map((t) => t.question));
  const remaining = pool.filter((q) => !asked.has(q));
  return remaining[Math.floor(Math.random() * remaining.length)] || pool[session.turns.length % pool.length];
}

export async function evaluateAnswer(session, question, answer) {
  const ai = await aiJSON({
    schema: evalSchema,
    system: 'You are an expert technical interviewer. Evaluate answers strictly but fairly, like a real interviewer at a top Indian product company. Point out factually incorrect statements explicitly.',
    user: `Interview type: ${session.type}. Role: ${session.role || 'Software Engineer'}.
Question: ${question}
Candidate answer: """${answer.slice(0, 4000)}"""

Return JSON: { "score": 0-10 overall, "technical": 0-10, "communication": 0-10, "feedback": 2-3 sentences, "mistakes": [incorrect or missing points], "improvedAnswer": a strong model answer (4-8 sentences) }`,
    maxTokens: 1200,
  });
  if (ai) return ai;

  // Heuristic fallback: compare with bank answer keywords, length and structure.
  const bank = Object.values(QUESTION_BANK).flatMap((t) => t.questions).find((q) => q.q === question);
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const keyTerms = bank ? [...new Set(bank.a.toLowerCase().match(/[a-z][a-z+-]{5,}/g) || [])].filter((t) => !STOPWORDS.has(t) && !GENERIC.has(t)).slice(0, 20) : [];
  const covered = keyTerms.filter((t) => answer.toLowerCase().includes(t));
  const coverage = keyTerms.length ? covered.length / keyTerms.length : 0.5;
  const lengthFactor = Math.min(words.length / 80, 1);
  const technical = Math.round(Math.min(10, 2 + coverage * 6 + lengthFactor * 2));
  const communication = Math.round(Math.min(10, 3 + lengthFactor * 4 + (/[.!?]/.test(answer) ? 1 : 0) + (/for example|e\.g\.|such as|because/i.test(answer) ? 2 : 0)));
  return {
    score: Math.round((technical * 0.7 + communication * 0.3) * 10) / 10,
    technical,
    communication,
    feedback: words.length < 25 ? 'Your answer is too brief — interviewers expect you to explain the concept, give an example, and mention trade-offs.' : coverage > 0.4 ? 'Good coverage of the key ideas. Add a concrete example from your own work to stand out.' : 'You touched on the topic but missed several key points. Structure it as: definition → how it works → example → trade-offs.',
    mistakes: (() => {
      const missed = keyTerms.filter((t) => !covered.includes(t)).slice(0, 5);
      return missed.length ? [`Key concepts you could cover: ${missed.join(', ')}`] : [];
    })(),
    improvedAnswer: bank?.a || 'Structure: define the concept, explain how it works, give a real example, and close with trade-offs or edge cases.',
  };
}

export async function finalReport(session) {
  const turns = session.turns.filter((t) => t.evaluation);
  const avg = (k) => (turns.length ? Math.round((turns.reduce((s, t) => s + (t.evaluation[k] || 0), 0) / turns.length) * 10) : 0);
  const base = { overall: avg('score'), technical: avg('technical'), communication: avg('communication') };
  const ai = await aiJSON({
    schema: reportSchema,
    system: 'You are an interview panel lead writing concise feedback for a candidate.',
    user: `Interview type: ${session.type}. Scores (out of 100): ${JSON.stringify(base)}.
${turns.map((t, i) => `Q${i + 1}: ${t.question}\nA: ${t.answer}\nScore: ${t.evaluation.score}/10. Feedback: ${t.evaluation.feedback}`).join('\n\n')}

Return JSON: { "strengths": [3 strings], "improvements": [3-4 strings], "verdict": one sentence hiring-signal style verdict }`,
    maxTokens: 800,
  });
  return {
    ...base,
    ...(ai || {
      strengths: turns.filter((t) => t.evaluation.score >= 7).map((t) => `Strong answer on: ${t.question.slice(0, 70)}`).slice(0, 3),
      improvements: turns.filter((t) => t.evaluation.score < 6).map((t) => `Revisit: ${t.question.slice(0, 70)}`).slice(0, 4),
      verdict: base.overall >= 75 ? 'Strong performance — ready for real interviews.' : base.overall >= 55 ? 'Promising — tighten fundamentals and add concrete examples.' : 'Needs more preparation — focus on core concepts before the next attempt.',
    }),
  };
}

// ---------- Career assistant ----------
export async function assistantReply({ user, resume, history, message }) {
  const skills = resume ? flattenSkills(resume.parsed?.skills) : [];
  const top = resume?.roleMatches?.slice(0, 3).map((r) => `${r.title} (${r.score}%, missing: ${r.missingSkills.slice(0, 4).join(', ')})`).join('; ');
  const context = `User: ${user.name}. Experience: ${user.experienceYears || resume?.parsed?.experienceYears || 0} years. Current role: ${user.currentRole || 'n/a'}. Target roles: ${user.targetRoles?.join(', ') || 'n/a'}. Preferred locations: ${user.preferredLocations?.join(', ') || 'n/a'}.
Skills from resume: ${skills.join(', ') || 'no resume uploaded'}.
Computed role matches: ${top || 'n/a'}.
Resume weaknesses: ${resume?.analysis?.weaknesses?.join('; ') || 'n/a'}.`;

  const reply = await aiChat([
    { role: 'system', content: `You are लक्ष्यAI Career Assistant — a sharp, warm career coach for software engineers in India. Use the user's profile to personalise every answer. Be concise, practical and structured (use markdown headings/bullets when useful). If you are unsure about company-specific facts, say so rather than guessing.\n\nPROFILE:\n${context}` },
    ...history.slice(-12).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ]);
  if (reply) return reply;

  const lower = message.toLowerCase();
  if (/role|career|path|switch/.test(lower) && resume?.roleMatches?.length) {
    const [a, b] = resume.roleMatches;
    const role = ROLES.find((r) => r.id === a.roleId);
    return `### Your best-fit paths\n\n1. **${a.title}** — ${a.score}% match. ${a.reason}\n2. **${b.title}** — ${b.score}% match.\n\n**To strengthen ${a.title}:** learn ${a.missingSkills.slice(0, 3).join(', ') || 'advanced topics'}.\n\n**Roadmap:**\n${role.roadmap.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n_Tip: add a GROQ_API_KEY on the server for fully conversational answers._`;
  }
  if (/resume|cv|ats/.test(lower)) {
    return `### Resume quick wins\n\n${(resume?.analysis?.improvements || []).slice(0, 4).map((i) => `- **${i.title}** — ${i.detail}`).join('\n') || '- Upload your resume in **Resume Analyzer** first.'}\n\nRun the **ATS Analyzer** with a specific job description to see missing keywords.`;
  }
  return `I can help with career paths, resume improvements, interview prep and study schedules.\n\nTry asking:\n- "Which role suits me best?"\n- "How do I improve my resume?"\n- "Make me a 2-week prep plan for backend interviews"\n\n_The AI engine is running in offline mode. Add a GROQ_API_KEY on the server to unlock full conversations._`;
}
