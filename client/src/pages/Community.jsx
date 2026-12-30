import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Users, Plus, ThumbsUp, Flag, Search, Building2, X, ChevronDown } from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { Card, PageHeader, Button, Badge, DataLabel, labelFromText, Modal, Field, EmptyState, PageLoader, Tabs } from '../components/ui';
import { cn, timeAgo } from '../lib/utils';

const OUTCOME_TONE = { selected: 'green', rejected: 'red', pending: 'amber', withdrew: 'neutral' };
const LEVELS = [['intern', 'Intern'], ['0-1', '0–1 yrs'], ['1-3', '1–3 yrs'], ['3-5', '3–5 yrs'], ['5+', '5+ yrs']];

export function Difficulty({ value }) {
  return (
    <span className="inline-flex items-center gap-0.5" title={`Difficulty ${value}/5`} aria-label={`Difficulty ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={cn('h-1.5 w-3 rounded-full', i <= value ? 'bg-saffron' : 'bg-white/10')} />)}
    </span>
  );
}

export function ExperienceCard({ e, onChange }) {
  const [open, setOpen] = useState(false);
  const upvote = async () => {
    const { data } = await api.post(`/experiences/${e._id}/upvote`);
    onChange?.({ ...e, upvoteCount: data.upvoteCount, upvoted: data.upvoted });
  };
  const report = async () => {
    const reason = prompt('What is incorrect or outdated about this experience?');
    if (!reason || reason.length < 3) return;
    await api.post(`/experiences/${e._id}/report`, { reason });
    toast.success('Thanks, we’ll review it');
  };
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to={`/app/companies/${encodeURIComponent(e.company)}`} className="text-lg font-semibold text-white hover:text-saffron">{e.company}</Link>
          <p className="text-sm text-slate-400">{e.role} · {LEVELS.find((l) => l[0] === e.experienceLevel)?.[1]}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DataLabel kind={labelFromText(e.dataLabel)} />
          <Badge tone={OUTCOME_TONE[e.outcome]} className="capitalize">{e.outcome}</Badge>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <Difficulty value={e.difficulty} />
        <span>{e.rounds.length} rounds</span>
        <span>· {timeAgo(e.createdAt)}</span>
        {e.author?.name && <span>· by {e.author.name}</span>}
      </div>
      {e.topics?.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{e.topics.map((t) => <Badge key={t}>{t}</Badge>)}</div>}

      <button onClick={() => setOpen(!open)} className="mt-4 inline-flex items-center gap-1 text-xs text-saffron hover:underline" aria-expanded={open}>
        <ChevronDown className={cn('h-3.5 w-3.5 transition', open && 'rotate-180')} />{open ? 'Hide' : 'Show'} rounds & questions
      </button>
      {open && (
        <div className="mt-3 space-y-3 border-l border-white/10 pl-4">
          {e.rounds.map((r, i) => (
            <div key={i}>
              <p className="text-sm font-semibold text-white">{i + 1}. {r.name} {r.type && <span className="text-xs font-normal text-slate-500">({r.type})</span>}</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-400">{r.questions.map((q) => <li key={q}>{q}</li>)}</ul>
              {r.notes && <p className="mt-1 text-xs text-slate-500">{r.notes}</p>}
            </div>
          ))}
          {e.tips && <p className="rounded-lg bg-saffron/[0.06] p-3 text-sm text-orange-100">💡 {e.tips}</p>}
        </div>
      )}
      <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-3">
        <button onClick={upvote} className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs transition', e.upvoted ? 'bg-saffron/15 text-saffron' : 'text-slate-400 hover:bg-white/[0.06]')}>
          <ThumbsUp className="h-3.5 w-3.5" />{e.upvoteCount} helpful
        </button>
        <button onClick={report} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-slate-500 hover:bg-white/[0.06] hover:text-rose-300"><Flag className="h-3.5 w-3.5" />Report</button>
      </div>
    </Card>
  );
}

const EMPTY_FORM = { company: '', role: '', experienceLevel: '0-1', outcome: 'selected', difficulty: 3, interviewedAt: '', tips: '', topics: '', rounds: [{ name: 'Round 1', type: 'technical', questions: '' }] };

function SubmitModal({ open, onClose, onCreated }) {
  const [f, setF] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const setRound = (i, k, v) => setF({ ...f, rounds: f.rounds.map((r, j) => (j === i ? { ...r, [k]: v } : r)) });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...f,
        interviewedAt: f.interviewedAt || undefined,
        topics: f.topics.split(',').map((t) => t.trim()).filter(Boolean),
        rounds: f.rounds.map((r) => ({ ...r, questions: r.questions.split('\n').map((q) => q.trim()).filter(Boolean) })),
      };
      await api.post('/experiences', payload);
      toast.success('Thanks for helping the community! 🙏');
      setF(EMPTY_FORM);
      onCreated();
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Share an interview experience" wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company *"><input className="field" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} required minLength={2} /></Field>
          <Field label="Role *"><input className="field" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} required minLength={2} /></Field>
          <Field label="Your experience level">
            <select className="field" value={f.experienceLevel} onChange={(e) => setF({ ...f, experienceLevel: e.target.value })}>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
          <Field label="Outcome">
            <select className="field" value={f.outcome} onChange={(e) => setF({ ...f, outcome: e.target.value })}>{['selected', 'rejected', 'pending', 'withdrew'].map((o) => <option key={o} value={o}>{o}</option>)}</select>
          </Field>
          <Field label={`Difficulty: ${f.difficulty}/5`}><input type="range" min={1} max={5} value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: Number(e.target.value) })} className="w-full accent-[#ff8a3d]" /></Field>
          <Field label="Interview date"><input type="date" className="field" value={f.interviewedAt} onChange={(e) => setF({ ...f, interviewedAt: e.target.value })} /></Field>
        </div>
        <Field label="Topics tested" hint="Comma separated, e.g. Node.js, DSA, System Design"><input className="field" value={f.topics} onChange={(e) => setF({ ...f, topics: e.target.value })} /></Field>
        <div className="space-y-3">
          <p className="label">Rounds</p>
          {f.rounds.map((r, i) => (
            <div key={i} className="rounded-xl border border-white/[0.07] p-3">
              <div className="mb-2 grid gap-2 sm:grid-cols-[1fr_160px_auto]">
                <input className="field" placeholder="Round name" value={r.name} onChange={(e) => setRound(i, 'name', e.target.value)} required />
                <select className="field" value={r.type} onChange={(e) => setRound(i, 'type', e.target.value)}>{['dsa', 'technical', 'design', 'hr', 'managerial'].map((t) => <option key={t}>{t}</option>)}</select>
                {f.rounds.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => setF({ ...f, rounds: f.rounds.filter((_, j) => j !== i) })} aria-label="Remove round"><X className="h-4 w-4" /></Button>}
              </div>
              <textarea className="field min-h-20" placeholder="Questions asked (one per line)" value={r.questions} onChange={(e) => setRound(i, 'questions', e.target.value)} />
            </div>
          ))}
          <Button type="button" variant="secondary" size="sm" icon={Plus} onClick={() => setF({ ...f, rounds: [...f.rounds, { name: `Round ${f.rounds.length + 1}`, type: 'technical', questions: '' }] })}>Add round</Button>
        </div>
        <Field label="Tips for others"><textarea className="field min-h-20" value={f.tips} onChange={(e) => setF({ ...f, tips: e.target.value })} /></Field>
        <p className="text-xs text-slate-500">Share only what you experienced. Don’t post confidential test content you agreed not to disclose.</p>
        <Button type="submit" className="w-full" loading={busy}>Publish experience</Button>
      </form>
    </Modal>
  );
}

export default function Community() {
  const [items, setItems] = useState(null);
  const [filters, setFilters] = useState({ company: '', role: '', level: '', sort: 'recent' });
  const [modal, setModal] = useState(false);

  const load = useCallback(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api.get('/experiences', { params }).then((r) => setItems(r.data.experiences));
  }, [filters]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div>
      <PageHeader eyebrow="Community" title="Interview Experiences" subtitle="Real interview experiences shared by candidates. Upvote what helped, and report anything outdated." actions={<><Link to="/app/companies"><Button variant="secondary" icon={Building2}>Company insights</Button></Link><Button icon={Plus} onClick={() => setModal(true)}>Share experience</Button></>} />
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input className="field pl-10" placeholder="Company" value={filters.company} onChange={(e) => setFilters({ ...filters, company: e.target.value })} />
        </div>
        <input className="field md:w-56" placeholder="Role" value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })} />
        <select className="field md:w-40" value={filters.level} onChange={(e) => setFilters({ ...filters, level: e.target.value })}>
          <option value="">All levels</option>{LEVELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <Tabs tabs={[{ value: 'recent', label: 'Recent' }, { value: 'top', label: 'Top' }]} value={filters.sort} onChange={(sort) => setFilters({ ...filters, sort })} />
      </div>
      {!items ? <PageLoader /> : items.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((e) => <ExperienceCard key={e._id} e={e} onChange={(n) => setItems(items.map((x) => (x._id === n._id ? n : x)))} />)}
        </div>
      ) : <EmptyState icon={Users} title="No experiences match" description="Be the first to share one for this company." action={<Button icon={Plus} onClick={() => setModal(true)}>Share experience</Button>} />}
      <SubmitModal open={modal} onClose={() => setModal(false)} onCreated={load} />
    </div>
  );
}
