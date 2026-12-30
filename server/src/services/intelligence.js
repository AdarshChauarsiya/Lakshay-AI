// Deterministic resume / JD intelligence. Every number shown to the user is computed here
// so it is explainable and reproducible; the LLM only adds narrative on top.
import { SKILL_INDEX, ACTION_VERBS, WEAK_PHRASES, STOPWORDS } from '../data/skills.js';
import { ROLES } from '../data/roles.js';

const clamp = (n, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));
const unique = (arr) => [...new Set(arr.filter(Boolean))];

export function extractSkills(text) {
  const found = {};
  for (const skill of SKILL_INDEX) {
    if (skill.patterns.some((p) => p.test(text))) {
      (found[skill.category] ||= []).push(skill.name);
    }
  }
  return found;
}

export const flattenSkills = (skills = {}) =>
  unique(Object.entries(skills).filter(([k]) => k !== 'soft').flatMap(([, v]) => v || []));

const SECTION_PATTERNS = {
  Summary: /^(professional\s+)?(summary|profile|objective|about me)\b/im,
  Experience: /^(work\s+|professional\s+)?(experience|employment|work history|internships?)\b/im,
  Projects: /^(personal\s+|academic\s+|key\s+)?projects?\b/im,
  Skills: /^(technical\s+)?(skills|technologies|tech stack|core competencies)\b/im,
  Education: /^(education|academics|academic background)\b/im,
  Certifications: /^(certifications?|courses|licenses)\b/im,
  Achievements: /^(achievements|awards|accomplishments|honors)\b/im,
};
const ESSENTIAL_SECTIONS = ['Summary', 'Experience', 'Projects', 'Skills', 'Education'];

export function extractBullets(text) {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^[•\-*▪◦]/.test(l) || (l.length > 40 && /^[A-Z][a-z]+ed\b/.test(l)))
    .map((l) => l.replace(/^[•\-*▪◦]\s*/, ''))
    .filter((l) => l.length > 25)
    .slice(0, 60);
}

function estimateYears(text) {
  const explicit = [...text.matchAll(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:professional\s+|industry\s+|work\s+)?experience/gi)]
    .map((m) => parseFloat(m[1]))
    .filter((n) => n < 40);
  if (explicit.length) return Math.max(...explicit);

  // Sum date ranges like "Jan 2022 – Present" / "2021 - 2023"
  const now = new Date();
  const month = '(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
  const re = new RegExp(`(?:${month}\\s*)?((?:19|20)\\d{2})\\s*[-–—to]+\\s*(?:(?:${month}\\s*)?((?:19|20)\\d{2})|(present|current|now|till date))`, 'gi');
  let months = 0;
  for (const m of text.matchAll(re)) {
    const start = parseInt(m[2], 10);
    const end = m[5] ? now.getFullYear() + now.getMonth() / 12 : parseInt(m[4], 10);
    if (end >= start && end - start < 15) months += (end - start) * 12 || 6;
  }
  return Math.round((months / 12) * 10) / 10;
}

export function parseResume(text) {
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0];
  const phone = (text.match(/\+?\d[\d\s().-]{8,16}\d/g) || []).find((m) => {
    const digits = m.replace(/\D/g, '').length;
    return digits >= 10 && digits <= 13 && !/^(19|20)\d{2}\s*[-–]/.test(m);
  });
  const links = unique((text.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|leetcode\.com|[\w-]+\.(?:dev|io|me|vercel\.app))\/?[\w\-/.]*/gi) || []).slice(0, 6));
  const sections = Object.entries(SECTION_PATTERNS).filter(([, re]) => re.test(text)).map(([k]) => k);
  const firstLine = text.split('\n').map((l) => l.trim()).find((l) => l && l.length < 50 && !/@|\d{5}/.test(l));
  return {
    name: firstLine,
    email,
    phone: phone?.replace(/\s+/g, ' ').trim(),
    links,
    sections,
    missingSections: ESSENTIAL_SECTIONS.filter((s) => !sections.includes(s)),
    experienceYears: estimateYears(text),
    skills: extractSkills(text),
    bullets: extractBullets(text),
  };
}

const hasMetric = (b) => /\d+\s*(%|x|\+|k\b|m\b|ms|users|requests|rps|lpa|crore|lakh)|\$\d|₹\d|\b\d{2,}\b/i.test(b);
const startsWithAction = (b) => ACTION_VERBS.some((v) => b.toLowerCase().startsWith(v.toLowerCase())) || /^[A-Z][a-z]+ed\b/.test(b);
const isWeak = (b) => WEAK_PHRASES.some((p) => b.toLowerCase().includes(p));

export function analyzeBullets(bullets) {
  const total = bullets.length || 1;
  const withMetrics = bullets.filter(hasMetric).length;
  const actionLed = bullets.filter(startsWithAction).length;
  const weak = bullets
    .filter((b) => isWeak(b) || (!hasMetric(b) && !startsWithAction(b)))
    .slice(0, 8)
    .map((b) => ({
      original: b,
      issue: isWeak(b)
        ? 'Uses passive phrasing — lead with what you did, not what you were responsible for.'
        : !hasMetric(b)
          ? 'No measurable outcome — add a number (latency, users, %, time saved).'
          : 'Does not start with a strong action verb.',
    }));
  return { metricRatio: withMetrics / total, actionRatio: actionLed / total, weak };
}

export function scoreResume(parsed, wordCount) {
  const flat = flattenSkills(parsed.skills);
  const { metricRatio, actionRatio } = analyzeBullets(parsed.bullets);
  const structure = clamp(100 - parsed.missingSections.length * 18 - (parsed.email ? 0 : 10) - (parsed.links.length ? 0 : 8));
  const skills = clamp(25 + flat.length * 5);
  const impact = clamp(20 + metricRatio * 55 + actionRatio * 25);
  const lengthScore = wordCount < 250 ? 45 : wordCount > 1100 ? 70 : 95;
  const content = clamp(lengthScore * 0.5 + Math.min(parsed.bullets.length, 18) * 2.8);
  const overall = clamp(content * 0.25 + impact * 0.3 + skills * 0.25 + structure * 0.2);
  return { overall, breakdown: { content, impact, skills, structure } };
}

export function matchRoles(skills, years = 0) {
  const have = new Set(flattenSkills(skills));
  return ROLES.map((role) => {
    const coreHit = role.core.filter((s) => have.has(s));
    const bonusHit = role.bonus.filter((s) => have.has(s));
    const max = role.core.length * 2 + role.bonus.length;
    let score = ((coreHit.length * 2 + bonusHit.length) / max) * 100;
    // Core coverage matters most — boost when the fundamentals are there.
    score = score * 0.6 + (coreHit.length / role.core.length) * 40;
    if (years > role.maxYears + 2) score -= 5;
    const missing = [...role.core.filter((s) => !have.has(s)), ...role.bonus.filter((s) => !have.has(s))];
    return {
      roleId: role.id,
      title: role.title,
      score: clamp(score),
      matchedSkills: [...coreHit, ...bonusHit],
      missingSkills: missing.slice(0, 8),
      reason: coreHit.length
        ? `You cover ${coreHit.length}/${role.core.length} core skills (${coreHit.slice(0, 4).join(', ')})${bonusHit.length ? ` plus ${bonusHit.length} bonus skills` : ''}.`
        : 'Few of the core skills for this role appear on your resume yet.',
    };
  }).sort((a, b) => b.score - a.score);
}

// ---------- ATS ----------

function jdKeywords(jd) {
  const words = jd.toLowerCase().replace(/[^a-z0-9+#./\s-]/g, ' ').split(/\s+/);
  const counts = new Map();
  for (const w of words) {
    const t = w.replace(/^[.-]+|[.-]+$/g, '');
    if (t.length < 3 || STOPWORDS.has(t) || /^\d+$/.test(t)) continue;
    counts.set(t, (counts.get(t) || 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length);
  const repeated = ranked.filter(([, c]) => c >= 2);
  // Short JDs rarely repeat words — fall back to longer, distinctive single-mention terms.
  const pool = repeated.length >= 8 ? repeated : [...repeated, ...ranked.filter(([w, c]) => c === 1 && w.length >= 6)];
  return pool.slice(0, 25).map(([w]) => w);
}

export function atsAnalyze({ resumeText, parsed, jd }) {
  const lowerResume = resumeText.toLowerCase();
  const requiredSkills = flattenSkills(extractSkills(jd));
  const have = new Set(flattenSkills(parsed.skills));
  const matchedSkills = requiredSkills.filter((s) => have.has(s));
  const missingSkills = requiredSkills.filter((s) => !have.has(s));

  const skillTermsLower = new Set(requiredSkills.map((s) => s.toLowerCase()));
  const keywords = jdKeywords(jd).filter((k) => !skillTermsLower.has(k));
  const matchedKeywords = keywords.filter((k) => lowerResume.includes(k));
  const missingKeywords = keywords.filter((k) => !lowerResume.includes(k));

  const jdYears = parseFloat(jd.match(/(\d+)\+?\s*(?:-\s*\d+\s*)?years?/i)?.[1] ?? '0');
  const experience = jdYears ? clamp(100 - Math.max(0, jdYears - parsed.experienceYears) * 22) : 80;

  const { metricRatio, actionRatio, weak } = analyzeBullets(parsed.bullets);
  const impact = clamp(25 + metricRatio * 50 + actionRatio * 25);

  const formattingIssues = [];
  if (parsed.missingSections.length) formattingIssues.push(`Missing sections: ${parsed.missingSections.join(', ')}`);
  if (!parsed.email) formattingIssues.push('No email address detected — ATS may fail to create your candidate profile.');
  if (!parsed.phone) formattingIssues.push('No phone number detected.');
  if (!parsed.links.length) formattingIssues.push('Add LinkedIn / GitHub / portfolio links.');
  if (parsed.bullets.length < 6) formattingIssues.push('Few bullet points detected — use bullet points under each role/project for easier parsing.');
  const words = resumeText.split(/\s+/).length;
  if (words > 1100) formattingIssues.push('Resume is long (>1100 words) — aim for 1 page (0–3 yrs) or 2 pages max.');
  if (words < 250) formattingIssues.push('Resume is very short — add more detail on impact and technologies.');

  const structure = clamp(100 - formattingIssues.length * 12);
  const skillsScore = requiredSkills.length ? clamp((matchedSkills.length / requiredSkills.length) * 100) : 70;
  const keywordScore = keywords.length ? clamp((matchedKeywords.length / keywords.length) * 100) : 70;
  const score = clamp(skillsScore * 0.35 + keywordScore * 0.2 + experience * 0.15 + structure * 0.15 + impact * 0.15);

  const usedVerbs = new Set(parsed.bullets.map((b) => b.split(' ')[0]?.toLowerCase()));
  return {
    score,
    breakdown: { keywords: keywordScore, skills: skillsScore, experience, structure, impact },
    requiredSkills,
    matchedSkills,
    missingSkills,
    matchedKeywords,
    missingKeywords: missingKeywords.slice(0, 15),
    formattingIssues,
    weakBullets: weak,
    actionVerbs: ACTION_VERBS.filter((v) => !usedVerbs.has(v.toLowerCase())).slice(0, 12),
  };
}

// ---------- Rule-based narrative fallbacks (used when GROQ_API_KEY is absent) ----------

export function rulesResumeNarrative(parsed, score, topRole) {
  const flat = flattenSkills(parsed.skills);
  const { metricRatio, weak } = analyzeBullets(parsed.bullets);
  const strengths = [];
  const weaknesses = [];
  if (flat.length >= 12) strengths.push(`Broad technical toolkit with ${flat.length} recognised technologies.`);
  if ((parsed.skills.backend || []).length >= 3) strengths.push('Solid backend foundation (' + parsed.skills.backend.slice(0, 4).join(', ') + ').');
  if ((parsed.skills.frontend || []).length >= 3) strengths.push('Good frontend coverage (' + parsed.skills.frontend.slice(0, 4).join(', ') + ').');
  if ((parsed.skills.aiMl || []).length >= 2) strengths.push('Hands-on exposure to AI/ML (' + parsed.skills.aiMl.slice(0, 3).join(', ') + ').');
  if (metricRatio > 0.4) strengths.push('Many bullets quantify impact with numbers.');
  if (parsed.links.length) strengths.push('Includes professional links recruiters can verify.');
  if (metricRatio < 0.3) weaknesses.push('Most bullets lack measurable outcomes.');
  if (parsed.missingSections.length) weaknesses.push(`Missing ${parsed.missingSections.join(', ')} section(s).`);
  if (flat.length < 8) weaknesses.push('Limited technical keywords — ATS filters may skip this resume.');
  if (weak.length > 3) weaknesses.push('Several bullets use passive phrasing like "responsible for" or "worked on".');
  if (!(parsed.skills.cloudDevops || []).length) weaknesses.push('No cloud / deployment experience mentioned (Docker, AWS, CI/CD).');

  const improvements = [
    ...parsed.missingSections.map((s) => ({ title: `Add a ${s} section`, detail: `Recruiters and ATS parsers expect a clear "${s}" heading.`, priority: 'high' })),
    metricRatio < 0.4 && { title: 'Quantify your impact', detail: 'Rewrite bullets as Action + What + Result, e.g. "Reduced API latency by 40% by adding Redis caching".', priority: 'high' },
    topRole?.missingSkills?.length && { title: `Close gaps for ${topRole.title}`, detail: `Consider projects using ${topRole.missingSkills.slice(0, 3).join(', ')}.`, priority: 'medium' },
    !parsed.links.length && { title: 'Add GitHub & LinkedIn', detail: 'Links let interviewers verify your projects quickly.', priority: 'medium' },
  ].filter(Boolean);

  return {
    source: 'rules',
    summary: `${parsed.experienceYears ? `${parsed.experienceYears}+ years` : 'Early-career'} engineer skilled in ${flat.slice(0, 6).join(', ') || 'software development'}. Best aligned with ${topRole?.title || 'software engineering'} roles. Resume score ${score.overall}/100.`,
    domain: Object.entries(parsed.skills).filter(([k, v]) => k !== 'soft' && v?.length >= 2).map(([k]) => ({ languages: 'Programming', frontend: 'Frontend', backend: 'Backend', databases: 'Databases', cloudDevops: 'Cloud & DevOps', aiMl: 'AI / ML', tools: 'Engineering practices' })[k]),
    seniority: parsed.experienceYears >= 5 ? 'Senior' : parsed.experienceYears >= 2 ? 'Mid-level' : 'Entry-level',
    strengths: strengths.length ? strengths : ['Resume parsed successfully — add more detail to surface strengths.'],
    weaknesses,
    improvements,
    projects: [],
    experience: [],
    projectQuestions: flat.slice(0, 6).map((s) => ({ question: `Walk me through a project where you used ${s}. What trade-offs did you make?`, why: `${s} is listed on your resume.` })),
  };
}
