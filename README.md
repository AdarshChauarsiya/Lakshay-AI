# लक्ष्यAI — AI Career & Interview Intelligence

> Resume → Career fit → Jobs → ATS → Interview prep → Mock interview → Application tracking, in one MERN app.

लक्ष्यAI is built on one principle: **it's not a ChatGPT wrapper.** Every score (resume, role fit, ATS, job match) comes from a deterministic skill engine that shows its working. The LLM (Groq) adds the narrative on top: summaries, rewrites, prep plans, interviewer follow-ups and coaching. Every insight carries a provenance label: *Computed*, *AI-generated*, *AI-predicted*, *Community-reported*, *Source-backed* or *Sample data*.

## Quick start

```bash
npm run install:all          # installs root, server and client
cp server/.env.example server/.env   # already done for local dev
npm run dev                  # API on :5050, web app on http://localhost:5180
```

No MongoDB or API keys are needed to try it:

| Setting | If empty | If set |
|---|---|---|
| `MONGO_URI` | In-memory MongoDB (data resets on restart, sample community data is seeded) | Your MongoDB / Atlas |
| `GROQ_API_KEY` | Rule-based fallbacks for narratives, prep plans, grading and chat | Full AI via Groq (`llama-3.3-70b-versatile` by default) |
| `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` | Job Explorer shows setup instructions | Live job search + resume match ([free key](https://developer.adzuna.com)) |

## Features (Release 1 + parts of 2–4)

- **Auth & profile**: JWT + bcrypt, target roles, locations, salary, notice period, interview date, daily streak
- **Resume Analyzer**: PDF/DOCX/paste parsing; skill taxonomy across 8 categories; experience estimate; missing sections; resume score with breakdown; strengths, weaknesses, improvements; likely resume-based questions; version history
- **Career Paths**: compatibility for 8 roles (core skills weighted 2×, bonus 1×), matched/missing skills, primary/secondary path, roadmap, skill radar, one-click prep plan
- **ATS Analyzer**: weighted score (skills 35 / keywords 20 / experience 15 / structure 15 / impact 15), missing skills & keywords, formatting checks, weak-bullet rewrites, action verbs, recommendations, history, print-to-PDF
- **Job Explorer**: Adzuna live search, skill-match score per job, source and retrieval time, save to tracker
- **Company Explorer**: aggregated rounds, topics, difficulty, questions, all with provenance labels
- **Preparation Hub**: personalised plans (topics, priorities, Q&A with follow-ups, weekly schedule), question/topic tracking
- **Mock Interview**: 6 interview types, one question at a time, adaptive follow-ups (AI mode), per-answer scores, mistakes, model answers, final report
- **Career Assistant**: chat that knows your resume, gaps and goals (markdown, threads)
- **Application Tracker**: drag-and-drop board, recruiter details, status history, linked prep plan
- **Community**: submit, filter, upvote and report interview experiences
- **Analytics**: ATS trend, mock technical vs communication, topic progress, application funnel (chart ⇄ table views)

## Tech stack

React 19 + Vite · Tailwind CSS v4 · Zustand · Recharts · Motion · Node.js + Express 5 · MongoDB + Mongoose · Zod · JWT + bcrypt · Groq API · pdf-parse + mammoth

## Project structure

```
server/src
  config/      env + db (in-memory fallback)
  data/        skill taxonomy, role catalog, question bank
  services/    intelligence.js (deterministic scoring), coach.js (AI + fallbacks), ai.js (Groq client w/ zod validation), parser.js
  routes/      auth, users, resumes, ats, careers, jobs, prep, interviews, applications, assistant, experiences, dashboard
  models/      User, Resume, AtsReport, PrepPlan, MockInterview, Application, ChatThread, Experience
client/src
  components/  ui kit (ScoreRing, DataLabel, Modal…), layout, chart tooltip
  pages/       Landing, Auth, Dashboard, ResumeAnalyzer, Careers, AtsAnalyzer, JobExplorer, CompanyExplorer, PrepHub, MockInterview, Assistant, Tracker, Community, Analytics, Settings
```

## API overview

All routes are under `/api` and need `Authorization: Bearer <token>`, except auth.

`POST /auth/register` · `POST /auth/login` · `GET /auth/me` · `PATCH /users/me`
`POST /resumes/upload` (multipart `resume`) · `POST /resumes/text` · `GET /resumes` · `GET /resumes/active` · `POST /resumes/:id/activate` · `DELETE /resumes/:id`
`GET /careers/recommendations` · `GET /careers/roles` · `GET /careers/skill-gap/:roleId`
`POST /ats/analyze` · `GET /ats/history` · `GET /ats/:id`
`GET /jobs/status` · `GET /jobs/search?what=&where=&page=`
`POST /prep` · `GET /prep` · `GET /prep/:id` · `PATCH /prep/:id/topics/:topicId` · `PATCH /prep/:id/topics/:topicId/questions/:qId`
`POST /interviews` · `POST /interviews/:id/answer` · `POST /interviews/:id/finish` · `GET /interviews`
`GET|POST /applications` · `PATCH|DELETE /applications/:id`
`POST /assistant/chat` · `GET /assistant/threads`
`GET|POST /experiences` · `GET /experiences/companies[/:name]` · `POST /experiences/:id/upvote|report`
`GET /dashboard`

## Performance

- **Frontend**: pages are code-split and preloaded on nav hover/idle. Vendor chunks are stable (react, charts, markdown, icons), animation features load lazily, and the chart library loads only when a chart renders. A stale-while-revalidate cache shows revisited pages instantly. Uses `fetch` instead of axios, no per-card `backdrop-filter`, and the Devanagari font is subset to the brand glyphs.
- **Backend**: gzip; `.lean()` reads with field projections; compound `{ user, createdAt }` indexes; atomic positional updates for prep progress (responses ~99 B instead of the full plan); streak writes at most once per user per day; mock-interview grading and next-question generation run in parallel; identical LLM prompts are served from an in-memory TTL/LRU cache; per-user rate limit on AI endpoints.
- **Production**: `npm run build && NODE_ENV=production MONGO_URI=... npm start` serves the app and API from one Express process, with hashed assets cached for a year.

## Roadmap

Google login · voice answers in mock interviews · resume PDF export/editor · company career-page ingestion with BullMQ refresh jobs · duplicate/expired job detection · flashcards & revision reminders.

---
ATS scores are estimates, not actual employer ATS results.
