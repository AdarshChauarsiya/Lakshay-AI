import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { m, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { BookOpenCheck, Plus, ChevronDown, CheckCircle2, Circle, CircleDot, CalendarDays, ArrowLeft, Trash2, Sparkles, Eye, EyeOff, Target, Layers } from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { useApi } from '../lib/useApi';
import { Card, PageHeader, Button, Badge, DataLabel, Modal, Field, EmptyState, PageLoader, Progress, AiThinking, Tabs } from '../components/ui';
import { cn, daysUntil, fmtDate } from '../lib/utils';

const PRIORITY_TONE = { high: 'red', medium: 'amber', low: 'neutral' };
const DIFF_TONE = { easy: 'green', medium: 'amber', hard: 'red' };
const STATUS_NEXT = { todo: 'attempted', attempted: 'solved', solved: 'todo' };
const STATUS_ICON = { todo: Circle, attempted: CircleDot, solved: CheckCircle2 };
const STATUS_COLOR = { todo: 'text-slate-500', attempted: 'text-amber-400', solved: 'text-emerald-400' };

function CreatePlanModal({ open, onClose }) {
  const { data: rolesData } = useApi(open ? '/careers/roles' : null, { maxAge: Infinity }); // static catalog
  const roles = rolesData?.roles || [];
  const [form, setForm] = useState({ roleId: '', company: '', weeks: 4, interviewDate: '', jobDescription: '' });
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const roleId = form.roleId || roles[0]?.id || '';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/prep', { ...form, roleId, interviewDate: form.interviewDate || undefined });
      toast.success('Your personalised plan is ready');
      onClose();
      navigate(`/app/prep/${data.plan._id}`);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title="Generate a preparation plan">
      {busy ? <AiThinking label="Building your personalised roadmap" /> : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Target role">
            <select className="field" value={roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })}>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company (optional)"><input className="field" placeholder="e.g. Acme" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
            <Field label="Interview date (optional)"><input type="date" className="field" value={form.interviewDate} onChange={(e) => setForm({ ...form, interviewDate: e.target.value })} /></Field>
          </div>
          <Field label={`Duration: ${form.weeks} week${form.weeks > 1 ? 's' : ''}`}>
            <input type="range" min={1} max={8} value={form.weeks} onChange={(e) => setForm({ ...form, weeks: Number(e.target.value) })} className="w-full accent-[#ff8a3d]" />
          </Field>
          <Field label="Job description (optional)" hint="Adding the JD makes the plan far more targeted.">
            <textarea className="field min-h-28" value={form.jobDescription} onChange={(e) => setForm({ ...form, jobDescription: e.target.value })} />
          </Field>
          <Button type="submit" className="w-full" icon={Sparkles}>Generate plan</Button>
        </form>
      )}
    </Modal>
  );
}

function QuestionItem({ q, onStatus }) {
  const [show, setShow] = useState(false);
  const Icon = STATUS_ICON[q.status];
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-4">
      <div className="flex items-start gap-3">
        <button onClick={() => onStatus(STATUS_NEXT[q.status])} title={`Mark as ${STATUS_NEXT[q.status]}`} className="mt-0.5">
          <Icon className={cn('h-5 w-5 transition hover:scale-110', STATUS_COLOR[q.status])} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-white">{q.question}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={DIFF_TONE[q.difficulty]}>{q.difficulty}</Badge>
            <span className="text-[11px] capitalize text-slate-500">{q.status}</span>
            <button onClick={() => setShow(!show)} className="ml-auto inline-flex items-center gap-1 text-xs text-saffron hover:underline">
              {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{show ? 'Hide answer' : 'Reveal answer'}
            </button>
          </div>
          <AnimatePresence>
            {show && (
              <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-3 rounded-lg bg-white/[0.03] p-3 text-sm leading-relaxed text-slate-300">{q.answer}</div>
                {q.followUps?.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Likely follow-ups</p>
                    <ul className="list-disc space-y-1 pl-5 text-xs text-slate-400">{q.followUps.map((f) => <li key={f}>{f}</li>)}</ul>
                  </div>
                )}
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function PlanDetail({ id }) {
  const [plan, setPlan] = useState(null);
  const [open, setOpen] = useState(null);
  const [view, setView] = useState('topics');
  const navigate = useNavigate();
  useEffect(() => {
    api.get(`/prep/${id}`).then((r) => { setPlan(r.data.plan); setOpen(r.data.plan.topics[0]?._id); }).catch(() => navigate('/app/prep'));
  }, [id, navigate]);

  const stats = useMemo(() => {
    if (!plan) return null;
    const qs = plan.topics.flatMap((t) => t.questions);
    return { total: qs.length, solved: qs.filter((q) => q.status === 'solved').length, attempted: qs.filter((q) => q.status === 'attempted').length };
  }, [plan]);

  if (!plan) return <PageLoader />;

  // Optimistic: update the UI immediately, roll back if the server rejects.
  const patchTopic = (topicId, fn) => setPlan((p) => ({ ...p, topics: p.topics.map((t) => (t._id === topicId ? fn(t) : t)) }));
  const setTopic = async (t, completed) => {
    patchTopic(t._id, (x) => ({ ...x, completed }));
    try {
      await api.patch(`/prep/${id}/topics/${t._id}`, { completed });
    } catch (err) {
      patchTopic(t._id, (x) => ({ ...x, completed: !completed }));
      toast.error(errMsg(err));
    }
  };
  const setQ = async (t, q, status) => {
    const prev = q.status;
    const apply = (s) => patchTopic(t._id, (x) => ({ ...x, questions: x.questions.map((y) => (y._id === q._id ? { ...y, status: s } : y)) }));
    apply(status);
    try {
      await api.patch(`/prep/${id}/topics/${t._id}/questions/${q._id}`, { status });
    } catch (err) {
      apply(prev);
      toast.error(errMsg(err));
    }
  };
  const remove = async () => {
    if (!confirm('Delete this plan?')) return;
    await api.delete(`/prep/${id}`);
    navigate('/app/prep');
  };
  const countdown = daysUntil(plan.interviewDate);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link to="/app/prep"><Button variant="ghost" size="sm" icon={ArrowLeft}>All plans</Button></Link>
        <Button variant="danger" size="sm" icon={Trash2} onClick={remove}>Delete</Button>
      </div>
      <Card className="relative overflow-hidden p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand opacity-15 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap gap-2"><DataLabel kind={plan.source === 'ai' ? 'predicted' : 'rules'} />{countdown != null && <Badge tone="orange" icon={CalendarDays}>{countdown > 0 ? `${countdown} days to interview` : countdown === 0 ? 'Interview today!' : 'Interview passed'}</Badge>}</div>
            <h1 className="text-2xl font-bold md:text-3xl">{plan.title}</h1>
            <p className="mt-1 text-sm text-slate-400">Created {fmtDate(plan.createdAt)} · {plan.topics.length} topics · {stats.total} questions</p>
          </div>
          <div className="w-full max-w-xs space-y-3">
            <Progress value={(stats.solved / (stats.total || 1)) * 100} label="Questions solved" right={`${stats.solved}/${stats.total}`} tone="brand" />
            <Progress value={(plan.topics.filter((t) => t.completed).length / plan.topics.length) * 100} label="Topics completed" right={`${plan.topics.filter((t) => t.completed).length}/${plan.topics.length}`} tone="good" />
          </div>
        </div>
      </Card>

      <Tabs tabs={[{ value: 'topics', label: 'Topics & questions' }, { value: 'schedule', label: 'Weekly schedule' }]} value={view} onChange={setView} />

      {view === 'schedule' ? (
        <div className="grid gap-4 md:grid-cols-2">
          {plan.weeklyPlan.map((w) => (
            <Card key={w.week}>
              <p className="text-xs font-semibold uppercase tracking-wider text-saffron">Week {w.week}</p>
              <h3 className="mt-1 text-base font-semibold">{w.focus}</h3>
              <ul className="mt-3 space-y-2">{w.tasks.map((t) => <li key={t} className="flex gap-2 text-sm text-slate-300"><Target className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />{t}</li>)}</ul>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {plan.topics.map((t) => {
            const isOpen = open === t._id;
            const solved = t.questions.filter((q) => q.status === 'solved').length;
            return (
              <div key={t._id} className={cn('glass overflow-hidden', t.completed && 'opacity-70')}>
                <div className="flex items-center gap-3 p-4">
                  <button onClick={() => setTopic(t, !t.completed)} title={t.completed ? 'Mark incomplete' : 'Mark topic complete'}>
                    {t.completed ? <CheckCircle2 className="h-6 w-6 text-emerald-400" /> : <Circle className="h-6 w-6 text-slate-600 hover:text-slate-400" />}
                  </button>
                  <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setOpen(isOpen ? null : t._id)} aria-expanded={isOpen}>
                    <div className="min-w-0 flex-1">
                      <p className={cn('font-semibold text-white', t.completed && 'line-through')}>{t.name}</p>
                      <p className="truncate text-xs text-slate-500">{t.reason}</p>
                    </div>
                    <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge>
                    <span className="hidden text-xs text-slate-400 sm:inline">{solved}/{t.questions.length}</span>
                    <ChevronDown className={cn('h-5 w-5 text-slate-500 transition', isOpen && 'rotate-180')} />
                  </button>
                </div>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <m.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                      <div className="space-y-2 border-t border-white/[0.06] p-4">
                        {t.questions.map((q) => <QuestionItem key={q._id} q={q} onStatus={(s) => setQ(t, q, s)} />)}
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function PrepHub() {
  const { id } = useParams();
  const { data } = useApi(id ? null : '/prep');
  const plans = data?.plans;
  const [modal, setModal] = useState(false);

  if (id) return <PlanDetail id={id} />;
  if (!plans) return <PageLoader />;

  return (
    <div>
      <PageHeader eyebrow="Interview Intelligence" title="Preparation Hub" subtitle="Prioritised, personalised plans with a question bank, detailed answers and follow-ups. Track every question you solve." actions={<Button icon={Plus} onClick={() => setModal(true)}>New plan</Button>} />
      {plans.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((p, i) => (
            <m.div key={p._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link to={`/app/prep/${p._id}`}>
                <Card hover className="h-full">
                  <div className="mb-4 flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 ring-brand"><Layers className="h-5 w-5 text-saffron" /></div>
                    <DataLabel kind={p.source === 'ai' ? 'predicted' : 'rules'} />
                  </div>
                  <h3 className="font-semibold">{p.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{fmtDate(p.createdAt)}{p.interviewDate && ` · interview ${fmtDate(p.interviewDate)}`}</p>
                  <div className="mt-5 space-y-3">
                    <Progress value={(p.solved / (p.questionCount || 1)) * 100} label="Solved" right={`${p.solved}/${p.questionCount}`} tone="brand" />
                    <Progress value={(p.topicsDone / (p.topicCount || 1)) * 100} label="Topics" right={`${p.topicsDone}/${p.topicCount}`} tone="good" />
                  </div>
                </Card>
              </Link>
            </m.div>
          ))}
        </div>
      ) : (
        <EmptyState icon={BookOpenCheck} title="No preparation plans yet" description="Generate a plan for your target role. It’s tailored to your resume’s skill gaps." action={<Button icon={Sparkles} onClick={() => setModal(true)}>Generate my first plan</Button>} />
      )}
      <CreatePlanModal open={modal} onClose={() => setModal(false)} />
    </div>
  );
}
