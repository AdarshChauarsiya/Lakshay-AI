import { Link } from 'react-router-dom';
import { m } from 'motion/react';
import {
  ArrowRight, FileText, Compass, ScanSearch, BookOpenCheck, Mic, KanbanSquare, Sparkles, Calculator, Users, ShieldCheck,
  Target, Briefcase, Building2, CheckCircle2,
} from 'lucide-react';
import { Logo, Button, ScoreRing, Chip } from '../components/ui';
import { useAuth } from '../store/auth';

const JOURNEY = [
  { icon: FileText, title: 'Resume', text: 'Parse skills, projects & impact' },
  { icon: Compass, title: 'Career fit', text: 'Role compatibility scores' },
  { icon: Briefcase, title: 'Jobs', text: 'Match openings to your resume' },
  { icon: ScanSearch, title: 'ATS', text: 'Keyword & format gaps' },
  { icon: BookOpenCheck, title: 'Prepare', text: 'Personalised roadmap' },
  { icon: Mic, title: 'Mock', text: 'AI interviewer + feedback' },
  { icon: KanbanSquare, title: 'Track', text: 'Applications to offer' },
];

const PILLARS = [
  { icon: FileText, title: 'Resume Intelligence', text: 'Understand your strengths, weaknesses and the exact skills recruiters see. Get a resume score you can explain.', color: 'from-orange-500/20' },
  { icon: Compass, title: 'Career Intelligence', text: 'Compatibility scores across 8 engineering roles, missing skills per role and a learning roadmap to close the gap.', color: 'from-pink-500/20' },
  { icon: Building2, title: 'Job & Company Intelligence', text: 'Live job matching and company interview patterns, with every insight labelled by source.', color: 'from-violet-500/20' },
  { icon: Mic, title: 'Interview Intelligence', text: 'Prep plans, a question bank with answers, and an AI interviewer that asks follow-ups and scores you.', color: 'from-emerald-500/20' },
];

const fade = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-80px' }, transition: { duration: 0.6 } };

export default function Landing() {
  const { user } = useAuth();
  const cta = user ? '/app' : '/register';
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-bg" />
      <div className="pointer-events-none absolute -left-40 top-20 h-[28rem] w-[28rem] rounded-full bg-saffron/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 top-60 h-[32rem] w-[32rem] rounded-full bg-violet/20 blur-[120px]" />

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Logo />
        <nav className="flex items-center gap-2">
          {user ? (
            <Link to="/app"><Button size="sm" icon={ArrowRight}>Open dashboard</Button></Link>
          ) : (
            <>
              <Link to="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
              <Link to="/register"><Button size="sm">Get started</Button></Link>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
        <m.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-saffron" /> AI Career & Interview Intelligence
          </div>
          <h1 className="text-5xl font-bold leading-[1.05] md:text-7xl">
            Aim. Prepare.
            <br />
            <span className="text-gradient">Hit your लक्ष्य.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-slate-400">
            One platform for the whole journey: resume, best-fit role, ATS, interview prep, mock interview, offer. Numbers you can trust, guidance built around you.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={cta}><Button size="lg" icon={Target}>Start free, upload your resume</Button></Link>
            <a href="#how"><Button size="lg" variant="secondary">See how it works</Button></a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
            {['Explainable scores', 'Source-labelled insights', 'Works for freshers & SDEs'].map((t) => (
              <span key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-mint" />{t}</span>
            ))}
          </div>
        </m.div>

        {/* Product preview */}
        <m.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }} className="relative">
          <div className="absolute -inset-4 rounded-[2rem] bg-brand opacity-20 blur-3xl" />
          <div className="glass relative space-y-4 bg-ink-900/80 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500">Interview readiness</p>
                <p className="font-display text-lg font-semibold text-white">Backend Developer / SDE 1</p>
              </div>
              <ScoreRing value={82} size={96} stroke={8} />
            </div>
            <div className="space-y-3 rounded-xl bg-white/[0.03] p-4">
              {[['Node.js & Express', 92], ['Databases', 78], ['System Design', 54], ['DSA', 70]].map(([k, v]) => (
                <div key={k}>
                  <div className="mb-1 flex justify-between text-xs"><span className="text-slate-300">{k}</span><span className="text-white">{v}%</span></div>
                  <div className="h-1.5 rounded-full bg-white/5"><div className="h-full rounded-full bg-brand" style={{ width: `${v}%` }} /></div>
                </div>
              ))}
            </div>
            <div>
              <p className="mb-2 text-xs text-slate-500">Missing for this JD</p>
              <div className="flex flex-wrap gap-1.5">
                {['Kafka', 'Kubernetes', 'System Design'].map((s) => <Chip key={s} tone="missing">{s}</Chip>)}
                {['Node.js', 'MongoDB', 'Redis'].map((s) => <Chip key={s} tone="have">{s}</Chip>)}
              </div>
            </div>
            <div className="rounded-xl border border-violet/20 bg-violet/[0.06] p-3 text-sm">
              <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-violet-300"><Mic className="h-3.5 w-3.5" /> AI interviewer</p>
              <p className="text-slate-300">“You mentioned Redis caching cut latency by 40%. How did you handle cache invalidation?”</p>
            </div>
          </div>
        </m.div>
      </section>

      {/* Journey */}
      <section id="how" className="relative z-10 mx-auto max-w-7xl px-6 pb-24">
        <m.div {...fade} className="mb-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron">The complete journey</p>
          <h2 className="mt-3 text-3xl font-bold md:text-5xl">From resume to offer, in one place</h2>
        </m.div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {JOURNEY.map((s, i) => (
            <m.div key={s.title} {...fade} transition={{ duration: 0.5, delay: i * 0.06 }} className="glass group relative p-4 text-center transition hover:-translate-y-1">
              <span className="absolute right-3 top-2 font-display text-xs text-slate-600">0{i + 1}</span>
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 ring-brand">
                <s.icon className="h-5 w-5 text-saffron" />
              </div>
              <p className="text-sm font-semibold text-white">{s.title}</p>
              <p className="mt-1 text-xs text-slate-500">{s.text}</p>
            </m.div>
          ))}
        </div>
      </section>

      {/* Pillars */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-24">
        <div className="grid gap-5 md:grid-cols-2">
          {PILLARS.map((p, i) => (
            <m.div key={p.title} {...fade} transition={{ duration: 0.6, delay: i * 0.08 }} className={`glass relative overflow-hidden bg-gradient-to-br ${p.color} to-transparent p-8`}>
              <p.icon className="mb-5 h-8 w-8 text-white" />
              <h3 className="text-2xl font-bold">{p.title}</h3>
              <p className="mt-3 text-slate-400">{p.text}</p>
            </m.div>
          ))}
        </div>
      </section>

      {/* Trust */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-24">
        <m.div {...fade} className="glass grid gap-8 p-8 md:grid-cols-[1fr_1.4fr] md:p-12">
          <div>
            <ShieldCheck className="mb-4 h-8 w-8 text-mint" />
            <h2 className="text-3xl font-bold">More than a ChatGPT wrapper.</h2>
            <p className="mt-3 text-slate-400">
              Scores are worked out by a skill engine that shows its reasoning, not guessed by an LLM. AI adds the narrative and coaching on top, and every insight tells you where it came from.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              [Calculator, 'Computed', 'Resume, ATS and role scores come from a deterministic skill engine.'],
              [Sparkles, 'AI-predicted', 'Preparation suggestions and model answers generated for you.'],
              [Users, 'Community-reported', 'Interview experiences shared by real candidates.'],
              [ShieldCheck, 'Source-backed', 'Data with a traceable source URL and retrieval date.'],
            ].map(([Icon, t, d]) => (
              <div key={t} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <Icon className="mb-2 h-5 w-5 text-saffron" />
                <p className="text-sm font-semibold text-white">{t}</p>
                <p className="mt-1 text-xs text-slate-400">{d}</p>
              </div>
            ))}
          </div>
        </m.div>
      </section>

      <section className="relative z-10 mx-auto max-w-4xl px-6 pb-24 text-center">
        <m.div {...fade}>
          <h2 className="text-4xl font-bold md:text-5xl">
            Your next offer starts with <span className="font-deva text-gradient">लक्ष्य</span>.
          </h2>
          <Link to={cta} className="mt-8 inline-block"><Button size="lg" icon={ArrowRight}>Create your free account</Button></Link>
        </m.div>
      </section>

      <footer className="relative z-10 border-t border-white/[0.06] py-8 text-center text-xs text-slate-500">
        <Logo size="sm" className="mb-2" />
        <p>ATS scores are estimates, not actual employer ATS results. Built with MERN + Groq.</p>
      </footer>
    </div>
  );
}
