import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { m } from 'motion/react';
import {
  Target, Flame, CalendarClock, FileText, Compass, ScanSearch, Mic, BookOpenCheck, KanbanSquare, ArrowRight, TrendingUp,
  AlertTriangle, Sparkles, Cpu,
} from 'lucide-react';
import { useAuth } from '../store/auth';
import { Card, CardTitle, ScoreRing, Progress, Stat, Button, PageLoader, EmptyState, Badge, Skeleton } from '../components/ui';
import { SERIES } from '../components/ChartTooltip';
import { useApi } from '../lib/useApi';

const TrendArea = lazy(() => import('../components/charts/TrendArea'));
const ChartFallback = () => <Skeleton className="h-56" />;
import { daysUntil, fmtDate } from '../lib/utils';

const QUICK = [
  { to: '/app/resume', icon: FileText, label: 'Analyse resume', color: 'text-saffron' },
  { to: '/app/ats', icon: ScanSearch, label: 'Check ATS fit', color: 'text-rose' },
  { to: '/app/prep', icon: BookOpenCheck, label: 'Build prep plan', color: 'text-violet' },
  { to: '/app/mock', icon: Mic, label: 'Mock interview', color: 'text-mint' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { data: d } = useApi('/dashboard');
  if (!d) return <PageLoader />;

  const countdown = daysUntil(d.nextInterviewDate);
  const atsData = d.ats.history.map((h) => ({ name: fmtDate(h.date, { day: 'numeric', month: 'short' }), score: h.score, label: h.label }));
  const mockData = d.interviews.history.map((h) => ({ name: fmtDate(h.date, { day: 'numeric', month: 'short' }), score: h.overall }));

  return (
    <div className="space-y-6">
      {/* Hero */}
      <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass relative overflow-hidden p-6 md:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-brand opacity-20 blur-3xl" />
        <div className="relative flex flex-col items-start gap-8 md:flex-row md:items-center">
          <ScoreRing value={d.readiness} size={150} stroke={11} label="Readiness" />
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron">Your लक्ष्य</p>
            <h1 className="mt-2 text-3xl font-bold md:text-4xl">
              {d.resume?.topRoles?.[0] ? (
                <>Becoming {/^[aeiou]/i.test(d.resume.topRoles[0].title) ? 'an' : 'a'} <span className="text-gradient">{d.resume.topRoles[0].title}</span></>
              ) : (
                <>Let’s set your <span className="text-gradient">target</span></>
              )}
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-400">
              {d.resume ? d.resume.summary : 'Upload your resume to unlock role recommendations, skill gaps, ATS checks and a personalised prep plan.'}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {!d.resume && <Link to="/app/resume"><Button icon={FileText}>Upload resume</Button></Link>}
              {QUICK.filter((q) => d.resume || q.to !== '/app/resume').map((q) => (
                <Link key={q.to} to={q.to}>
                  <Button variant="secondary" size="sm" icon={q.icon}>{q.label}</Button>
                </Link>
              ))}
            </div>
          </div>
          {!d.aiEnabled && (
            <div className="max-w-[220px] rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-3 text-xs text-amber-200">
              <p className="mb-1 flex items-center gap-1.5 font-semibold"><Cpu className="h-3.5 w-3.5" /> Rule-based mode</p>
              Add a <code className="text-amber-100">GROQ_API_KEY</code> to the server to turn on AI narratives, mock follow-ups and chat.
            </div>
          )}
        </div>
      </m.div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={FileText} label="Resume score" value={d.resume?.score ?? '—'} hint={d.resume?.label || 'No resume yet'} />
        <Stat icon={ScanSearch} label="Latest ATS score" value={d.ats.latest ?? '—'} hint={`${d.ats.history.length} job descriptions checked`} accent="rose" />
        <Stat icon={Flame} label="Prep streak" value={`${d.streak?.current || 0}d`} hint={`Best: ${d.streak?.best || 0} days`} accent="violet" />
        <Stat
          icon={CalendarClock}
          label="Next interview"
          value={countdown == null ? '—' : countdown <= 0 ? 'Today' : `${countdown}d`}
          hint={d.nextInterviewDate ? fmtDate(d.nextInterviewDate) : 'Set a date in Settings or Tracker'}
          accent="mint"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Role matches */}
        <Card className="lg:col-span-2">
          <CardTitle icon={Compass} action={<Link to="/app/careers" className="text-xs text-saffron hover:underline">All roles →</Link>}>
            Role compatibility
          </CardTitle>
          {d.resume?.topRoles?.length ? (
            <div className="space-y-4">
              {d.resume.topRoles.map((r, i) => (
                <div key={r.roleId} className="flex items-center gap-4">
                  <span className="w-5 font-display text-sm text-slate-500">{i + 1}</span>
                  <div className="flex-1">
                    <Progress value={r.score} label={r.title} />
                    <p className="mt-1 truncate text-[11px] text-slate-500">Missing: {r.missingSkills.slice(0, 4).join(', ') || 'nothing major'}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={Compass} title="No role matches yet" description="Upload a resume to see which roles fit you best." />
          )}
        </Card>

        {/* Prep */}
        <Card>
          <CardTitle icon={BookOpenCheck} action={<Link to="/app/prep" className="text-xs text-saffron hover:underline">Open →</Link>}>
            Preparation progress
          </CardTitle>
          {d.prep.questions ? (
            <div className="space-y-4">
              <div className="flex items-end justify-between">
                <p className="font-display text-4xl font-bold text-white">{d.prep.solved}<span className="text-lg text-slate-500">/{d.prep.questions}</span></p>
                <Badge tone="violet">{d.prep.topicsDone}/{d.prep.topics} topics done</Badge>
              </div>
              <Progress value={(d.prep.solved / d.prep.questions) * 100} tone="brand" />
              {d.prep.weakTopics.length > 0 && (
                <div className="rounded-xl bg-white/[0.03] p-3">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-amber-300"><AlertTriangle className="h-3.5 w-3.5" /> Focus next</p>
                  {d.prep.weakTopics.map((t) => (
                    <p key={t.topic} className="flex justify-between text-xs text-slate-400"><span className="truncate">{t.topic}</span><span>{t.pct}%</span></p>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <EmptyState icon={BookOpenCheck} title="No plan yet" action={<Link to="/app/prep"><Button size="sm" icon={Sparkles}>Generate plan</Button></Link>} />
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={TrendingUp}>ATS score history</CardTitle>
          {atsData.length > 1 ? (
            <Suspense fallback={<ChartFallback />}>
              <TrendArea data={atsData} color={SERIES[0]} name="ATS score" id="ats-g" />
            </Suspense>
          ) : (
            <EmptyState icon={ScanSearch} title={atsData.length ? `Latest: ${atsData[0].score}/100` : 'No ATS checks yet'} description="Run at least two ATS checks to see your trend." action={<Link to="/app/ats"><Button size="sm" variant="secondary">Run ATS check</Button></Link>} />
          )}
        </Card>

        <Card>
          <CardTitle icon={Mic}>Mock interview performance</CardTitle>
          {mockData.length > 1 ? (
            <Suspense fallback={<ChartFallback />}>
              <TrendArea data={mockData} color={SERIES[1]} name="Overall" id="mock-g" />
            </Suspense>
          ) : (
            <EmptyState icon={Mic} title={mockData.length ? `Last score: ${mockData[0].score}/100` : 'No interviews yet'} description="Complete two mock interviews to see your trend." action={<Link to="/app/mock"><Button size="sm" variant="secondary">Start mock</Button></Link>} />
          )}
        </Card>
      </div>

      <Card>
        <CardTitle icon={KanbanSquare} action={<Link to="/app/tracker" className="text-xs text-saffron hover:underline">Tracker →</Link>}>
          Application pipeline
        </CardTitle>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {d.applications.pipeline.map((p) => (
            <div key={p.status} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-center">
              <p className="font-display text-2xl font-bold text-white">{p.count}</p>
              <p className="text-[11px] capitalize text-slate-400">{p.status}</p>
            </div>
          ))}
        </div>
        {d.applications.upcoming.length > 0 && (
          <div className="mt-4 space-y-2">
            {d.applications.upcoming.map((a) => (
              <div key={a._id} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-4 py-2.5 text-sm">
                <span><span className="font-medium text-white">{a.company}</span> <span className="text-slate-400">· {a.role}</span></span>
                <Badge tone="orange" icon={CalendarClock}>{fmtDate(a.interviewDate)}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      {!user?.targetRoles?.length && (
        <Link to="/app/settings" className="glass flex items-center justify-between p-5 transition hover:border-saffron/30">
          <div className="flex items-center gap-3">
            <Target className="h-5 w-5 text-saffron" />
            <p className="text-sm text-slate-300">Complete your profile (target roles, locations, salary) for sharper recommendations.</p>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-500" />
        </Link>
      )}
    </div>
  );
}
