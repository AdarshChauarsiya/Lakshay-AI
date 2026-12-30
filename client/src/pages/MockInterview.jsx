import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { m, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { Mic, Code2, Server, Layout, Network, HeartHandshake, Cpu, Send, Flag, Bot, User, Trophy, ThumbsUp, TrendingUp, ArrowLeft, History, Loader2, AlertCircle, Lightbulb } from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { useApi } from '../lib/useApi';
import { Card, CardTitle, PageHeader, Button, ScoreRing, Badge, Field, Progress, EmptyState, PageLoader } from '../components/ui';
import { cn, fmtDate, scoreTone, toneText } from '../lib/utils';

const TYPES = [
  { value: 'technical', label: 'Technical', icon: Cpu, desc: 'Core CS + language fundamentals' },
  { value: 'backend', label: 'Backend', icon: Server, desc: 'Node, APIs, databases, scaling' },
  { value: 'frontend', label: 'Frontend', icon: Layout, desc: 'JavaScript, React, performance' },
  { value: 'dsa', label: 'DSA', icon: Code2, desc: 'Problem solving & complexity' },
  { value: 'system-design', label: 'System Design', icon: Network, desc: 'Architecture & trade-offs' },
  { value: 'hr', label: 'HR / Behavioural', icon: HeartHandshake, desc: 'STAR stories, motivation, culture' },
];

function Setup() {
  const [form, setForm] = useState({ type: 'technical', role: 'Software Engineer', company: '', totalQuestions: 5 });
  const [busy, setBusy] = useState(false);
  const { data: hist } = useApi('/interviews');
  const history = hist?.sessions || [];
  const navigate = useNavigate();

  const start = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/interviews', form);
      navigate(`/app/mock/${data.session._id}`);
    } catch (err) {
      toast.error(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Interview Intelligence" title="AI Mock Interview" subtitle="One question at a time, follow-ups that adapt to your answers, and a score and model answer for every response." />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <p className="label">Interview type</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TYPES.map((t) => (
              <button key={t.value} onClick={() => setForm({ ...form, type: t.value })} className={cn('rounded-2xl border p-4 text-left transition', form.type === t.value ? 'ring-brand bg-white/[0.04]' : 'border-white/[0.07] hover:border-white/20 hover:bg-white/[0.02]')}>
                <t.icon className={cn('mb-3 h-6 w-6', form.type === t.value ? 'text-saffron' : 'text-slate-500')} />
                <p className="font-semibold text-white">{t.label}</p>
                <p className="mt-0.5 text-xs text-slate-400">{t.desc}</p>
              </button>
            ))}
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Field label="Role"><input className="field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></Field>
            <Field label="Company (optional)"><input className="field" placeholder="Any" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
            <Field label="Questions">
              <select className="field" value={form.totalQuestions} onChange={(e) => setForm({ ...form, totalQuestions: Number(e.target.value) })}>
                {[3, 5, 7, 10].map((n) => <option key={n} value={n}>{n} questions</option>)}
              </select>
            </Field>
          </div>
          <Button size="lg" className="mt-6" icon={Mic} loading={busy} onClick={start}>Start interview</Button>
        </Card>
        <Card>
          <CardTitle icon={History}>Past interviews</CardTitle>
          {history.length ? (
            <div className="space-y-2">
              {history.map((s) => (
                <Link key={s._id} to={`/app/mock/${s._id}`} className="flex items-center justify-between rounded-xl border border-white/[0.06] p-3 transition hover:bg-white/[0.03]">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium capitalize text-white">{s.type.replace('-', ' ')}{s.company && ` · ${s.company}`}</p>
                    <p className="text-[11px] text-slate-500">{fmtDate(s.createdAt)} · {s.status === 'completed' ? 'completed' : 'in progress'}</p>
                  </div>
                  {s.report?.overall != null ? <span className={cn('font-display text-lg font-bold', toneText[scoreTone(s.report.overall)])}>{s.report.overall}</span> : <Badge tone="amber">resume</Badge>}
                </Link>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">No interviews yet. Your first one is a click away.</p>}
        </Card>
      </div>
    </div>
  );
}

function Evaluation({ ev }) {
  const [open, setOpen] = useState(false);
  return (
    <m.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="ml-11 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className={cn('font-display text-2xl font-bold', toneText[scoreTone(ev.score * 10)])}>{ev.score}<span className="text-sm text-slate-500">/10</span></span>
        <Badge tone="blue">Technical {ev.technical}/10</Badge>
        <Badge tone="violet">Communication {ev.communication}/10</Badge>
      </div>
      <p className="mt-2 text-sm text-slate-300">{ev.feedback}</p>
      {ev.mistakes?.length > 0 && (
        <ul className="mt-2 space-y-1">{ev.mistakes.map((m) => <li key={m} className="flex gap-2 text-xs text-rose-300"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{m}</li>)}</ul>
      )}
      <button onClick={() => setOpen(!open)} className="mt-3 inline-flex items-center gap-1 text-xs text-saffron hover:underline"><Lightbulb className="h-3.5 w-3.5" />{open ? 'Hide' : 'Show'} model answer</button>
      {open && <p className="mt-2 rounded-lg bg-emerald-500/[0.05] p-3 text-sm text-slate-200">{ev.improvedAnswer}</p>}
    </m.div>
  );
}

function ReportView({ session }) {
  const r = session.report;
  return (
    <Card className="relative overflow-hidden p-6">
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand opacity-20 blur-3xl" />
      <div className="relative">
        <div className="mb-6 flex items-center gap-2"><Trophy className="h-5 w-5 text-saffron" /><h2 className="text-xl font-bold">Interview report</h2></div>
        <div className="flex flex-wrap items-center justify-around gap-6">
          <ScoreRing value={r.overall} size={140} label="Overall" />
          <ScoreRing value={r.technical} size={110} stroke={8} label="Technical" />
          <ScoreRing value={r.communication} size={110} stroke={8} label="Communication" />
        </div>
        <p className="mt-6 rounded-xl bg-white/[0.04] p-4 text-center text-sm font-medium text-white">{r.verdict}</p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-300"><ThumbsUp className="h-4 w-4" /> Strengths</p>
            <ul className="space-y-1.5">{(r.strengths?.length ? r.strengths : ['Keep practising to build standout answers.']).map((s) => <li key={s} className="text-sm text-slate-300">• {s}</li>)}</ul>
          </div>
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-amber-300"><TrendingUp className="h-4 w-4" /> Improve</p>
            <ul className="space-y-1.5">{(r.improvements?.length ? r.improvements : ['Great job — no major gaps.']).map((s) => <li key={s} className="text-sm text-slate-300">• {s}</li>)}</ul>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/app/mock"><Button icon={Mic}>Start another</Button></Link>
          <Link to="/app/prep"><Button variant="secondary">Go to preparation</Button></Link>
        </div>
      </div>
    </Card>
  );
}

function Session({ id }) {
  const [session, setSession] = useState(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const bottom = useRef();
  const navigate = useNavigate();

  useEffect(() => { api.get(`/interviews/${id}`).then((r) => setSession(r.data.session)).catch(() => navigate('/app/mock')); }, [id, navigate]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [session?.turns.length, busy]);

  if (!session) return <PageLoader />;
  const done = session.status === 'completed';
  const answered = session.turns.filter((t) => t.answer).length;

  const submit = async (e) => {
    e?.preventDefault();
    if (!answer.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/interviews/${id}/answer`, { answer });
      setSession(data.session);
      setAnswer('');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    if (!confirm('End the interview now and generate a report from answered questions?')) return;
    setBusy(true);
    const { data } = await api.post(`/interviews/${id}/finish`);
    setBusy(false);
    if (!data.session) return navigate('/app/mock');
    setSession(data.session);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link to="/app/mock"><Button variant="ghost" size="sm" icon={ArrowLeft}>Back</Button></Link>
        <div className="flex items-center gap-2">
          <Badge tone="orange" className="capitalize">{session.type.replace('-', ' ')}</Badge>
          {session.company && <Badge>{session.company}</Badge>}
          {!done && <Button variant="secondary" size="sm" icon={Flag} onClick={finish} disabled={busy || !answered}>End</Button>}
        </div>
      </div>
      <Progress value={(answered / session.totalQuestions) * 100} label="Progress" right={`${answered}/${session.totalQuestions}`} tone="brand" />

      <div className="space-y-5">
        <AnimatePresence initial={false}>
          {session.turns.map((t, i) => (
            <m.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand"><Bot className="h-4 w-4 text-white" /></div>
                <div className="glass rounded-tl-sm px-4 py-3">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-saffron">Question {i + 1}</p>
                  <p className="text-[15px] text-white">{t.question}</p>
                </div>
              </div>
              {t.answer && (
                <div className="flex flex-row-reverse gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10"><User className="h-4 w-4 text-slate-300" /></div>
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-white/[0.06] px-4 py-3 text-sm text-slate-200">{t.answer}</div>
                </div>
              )}
              {t.evaluation?.feedback && <Evaluation ev={t.evaluation} />}
            </m.div>
          ))}
        </AnimatePresence>
        {busy && (
          <div className="flex items-center gap-3 text-sm text-slate-400"><Loader2 className="h-4 w-4 animate-spin text-saffron" /> Evaluating your answer…</div>
        )}
      </div>

      {done ? <ReportView session={session} /> : (
        <form onSubmit={submit} className="glass sticky bottom-4 p-3">
          <textarea
            className="field min-h-28 resize-none border-0 bg-transparent focus:ring-0"
            placeholder="Type your answer… (Ctrl/⌘ + Enter to submit)"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && submit()}
            disabled={busy}
          />
          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-slate-500">{answer.trim().split(/\s+/).filter(Boolean).length} words · explain, give an example, mention trade-offs</span>
            <Button type="submit" icon={Send} loading={busy} disabled={!answer.trim()}>Submit</Button>
          </div>
        </form>
      )}
      <div ref={bottom} />
      {!session.turns.length && <EmptyState title="No questions" />}
    </div>
  );
}

export default function MockInterview() {
  const { id } = useParams();
  return id ? <Session id={id} /> : <Setup />;
}
