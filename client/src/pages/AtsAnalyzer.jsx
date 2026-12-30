import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ScanSearch, Copy, Check, AlertTriangle, Wand2, KeyRound, ListChecks, History, Zap, FileText, ArrowLeft, Printer } from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useAuth } from '../store/auth';
import { Card, CardTitle, PageHeader, Button, ScoreRing, Progress, Chip, Badge, DataLabel, AiThinking, Field, EmptyState } from '../components/ui';
import { cn, fmtDate, scoreTone, toneText } from '../lib/utils';

const PRIORITY_TONE = { high: 'red', medium: 'amber', low: 'neutral' };

function CopyBtn({ text }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500); }}
      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-400 hover:bg-white/10 hover:text-white"
    >
      {ok ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}{ok ? 'Copied' : 'Copy'}
    </button>
  );
}

function Report({ report, onBack }) {
  const ai = report.aiSource === 'ai';
  return (
    <div className="space-y-6 print:space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={onBack}>New analysis</Button>
        <Button variant="secondary" size="sm" icon={Printer} onClick={() => window.print()}>Save report as PDF</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Card className="flex flex-col items-center text-center">
          <ScoreRing value={report.score} size={170} stroke={12} label="ATS match" />
          <p className="mt-2 text-sm font-medium text-white">{report.jobTitle || 'Job'}{report.company && ` · ${report.company}`}</p>
          <div className="mt-2"><DataLabel kind="computed" /></div>
          <p className="mt-3 text-[11px] text-slate-500">Estimated score — not an actual employer ATS result.</p>
        </Card>
        <Card>
          <CardTitle icon={ListChecks}>Score breakdown</CardTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            {[['skills', 'Required skills', '35%'], ['keywords', 'JD keywords', '20%'], ['experience', 'Experience fit', '15%'], ['structure', 'Structure & format', '15%'], ['impact', 'Impact & verbs', '15%']].map(([k, label, w]) => (
              <Progress key={k} value={report.breakdown[k]} label={`${label} · weight ${w}`} />
            ))}
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white/[0.03] p-3 text-center"><p className="font-display text-2xl font-bold text-emerald-400">{report.matchedSkills.length}</p><p className="text-[11px] text-slate-400">skills matched</p></div>
            <div className="rounded-xl bg-white/[0.03] p-3 text-center"><p className="font-display text-2xl font-bold text-rose-400">{report.missingSkills.length}</p><p className="text-[11px] text-slate-400">skills missing</p></div>
            <div className="rounded-xl bg-white/[0.03] p-3 text-center"><p className="font-display text-2xl font-bold text-amber-400">{report.missingKeywords.length}</p><p className="text-[11px] text-slate-400">keywords missing</p></div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={Zap}>Required skills</CardTitle>
          <div className="flex flex-wrap gap-1.5">
            {report.matchedSkills.map((s) => <Chip key={s} tone="have">✓ {s}</Chip>)}
            {report.missingSkills.map((s) => <Chip key={s} tone="missing">✗ {s}</Chip>)}
            {!report.requiredSkills.length && <p className="text-sm text-slate-500">No recognised technical skills in this JD.</p>}
          </div>
        </Card>
        <Card>
          <CardTitle icon={KeyRound}>JD keywords</CardTitle>
          <div className="flex flex-wrap gap-1.5">
            {report.matchedKeywords.map((s) => <Chip key={s} tone="have">{s}</Chip>)}
            {report.missingKeywords.map((s) => <Chip key={s} tone="missing">{s}</Chip>)}
            {!report.matchedKeywords.length && !report.missingKeywords.length && <p className="text-sm text-slate-500">No repeated keywords found.</p>}
          </div>
        </Card>
      </div>

      {report.formattingIssues.length > 0 && (
        <Card>
          <CardTitle icon={AlertTriangle}>Formatting & completeness</CardTitle>
          <ul className="grid gap-2 md:grid-cols-2">
            {report.formattingIssues.map((f) => <li key={f} className="flex gap-2 rounded-xl bg-amber-500/[0.05] p-3 text-sm text-amber-100"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />{f}</li>)}
          </ul>
        </Card>
      )}

      <Card>
        <CardTitle icon={Wand2} action={<DataLabel kind={ai ? 'ai' : 'rules'} />}>Bullet point rewrites</CardTitle>
        {report.weakBullets.length ? (
          <div className="space-y-3">
            {report.weakBullets.map((b, i) => (
              <div key={i} className="grid gap-3 rounded-xl border border-white/[0.06] p-4 md:grid-cols-2">
                <div>
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-rose-300">Before</p>
                  <p className="text-sm text-slate-400 line-through decoration-rose-400/40">{b.original}</p>
                  <p className="mt-2 text-xs text-slate-500">{b.issue}</p>
                </div>
                <div className="rounded-lg bg-emerald-500/[0.05] p-3">
                  <div className="mb-1 flex items-center justify-between"><p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">After</p><CopyBtn text={b.rewrite} /></div>
                  <p className="text-sm text-slate-200">{b.rewrite}</p>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-slate-400">Your bullets look strong — no weak phrasing detected. 🎉</p>}
        {report.actionVerbs?.length > 0 && (
          <div className="mt-5">
            <p className="label">Strong action verbs you aren’t using yet</p>
            <div className="flex flex-wrap gap-1.5">{report.actionVerbs.map((v) => <Chip key={v}>{v}</Chip>)}</div>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle icon={ListChecks} action={<DataLabel kind={ai ? 'ai' : 'rules'} />}>Job-specific recommendations</CardTitle>
        <div className="grid gap-3 md:grid-cols-2">
          {report.recommendations.map((r, i) => (
            <div key={i} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="mb-1.5 flex items-start justify-between gap-2"><p className="text-sm font-semibold text-white">{r.title}</p><Badge tone={PRIORITY_TONE[r.priority] || 'neutral'}>{r.priority}</Badge></div>
              <p className="text-sm text-slate-400">{r.detail}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function AtsAnalyzer() {
  const { user } = useAuth();
  const [form, setForm] = useState({ jobTitle: '', company: '', jobDescription: '' });
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);
  const { data: hist, reload: loadHistory } = useApi('/ats/history');
  const history = hist?.reports || [];

  const analyze = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/ats/analyze', form);
      setReport(data.report);
      loadHistory();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const open = async (id) => {
    const { data } = await api.get(`/ats/${id}`);
    setReport(data.report);
  };

  return (
    <div>
      <PageHeader eyebrow="ATS Intelligence" title="ATS Analyzer" subtitle="Paste a job description to see how well your active resume matches: skills, keywords, experience, formatting and impact." />
      {!user?.activeResume ? (
        <EmptyState icon={FileText} title="Upload your resume first" description="The ATS analyzer compares your active resume against a job description." action={<Link to="/app/resume"><Button>Go to Resume Analyzer</Button></Link>} />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[1fr_280px]">
          <div className="min-w-0">
            {busy ? <Card><AiThinking label="Comparing your resume with the job description" /></Card> : report ? <Report report={report} onBack={() => setReport(null)} /> : (
              <Card className="p-6">
                <form onSubmit={analyze} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Job title"><input className="field" placeholder="Backend Engineer (SDE 1)" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} /></Field>
                    <Field label="Company"><input className="field" placeholder="Company name" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
                  </div>
                  <Field label="Job description" hint={`${form.jobDescription.length} characters · paste the full JD including requirements`}>
                    <textarea className="field min-h-72" placeholder="Paste the complete job description here…" value={form.jobDescription} onChange={(e) => setForm({ ...form, jobDescription: e.target.value })} required minLength={150} />
                  </Field>
                  <Button type="submit" size="lg" icon={ScanSearch} disabled={form.jobDescription.length < 150}>Analyse ATS match</Button>
                </form>
              </Card>
            )}
          </div>
          <aside className="print:hidden">
            <Card className="sticky top-24">
              <CardTitle icon={History}>History</CardTitle>
              {history.length ? (
                <div className="space-y-2">
                  {history.map((h) => (
                    <button key={h._id} onClick={() => open(h._id)} className={cn('flex w-full items-center justify-between gap-2 rounded-xl border border-white/[0.06] p-3 text-left transition hover:bg-white/[0.03]', report?._id === h._id && 'border-saffron/30 bg-saffron/[0.05]')}>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">{h.jobTitle || 'Untitled JD'}</p>
                        <p className="truncate text-[11px] text-slate-500">{h.company || '—'} · {fmtDate(h.createdAt, { day: 'numeric', month: 'short' })}</p>
                      </div>
                      <span className={cn('font-display text-lg font-bold', toneText[scoreTone(h.score)])}>{h.score}</span>
                    </button>
                  ))}
                </div>
              ) : <p className="text-sm text-slate-500">Your past analyses appear here.</p>}
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
