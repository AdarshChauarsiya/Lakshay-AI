import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { m } from 'motion/react';
import toast from 'react-hot-toast';
import {
  UploadCloud, FileText, ClipboardPaste, CheckCircle2, AlertCircle, Lightbulb, Code2, Briefcase, MessageCircleQuestion,
  Trash2, Star, History, Compass, Mail, Phone, Link2, ScanSearch,
} from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../store/auth';
import { Card, CardTitle, PageHeader, Button, ScoreRing, Progress, Chip, Badge, DataLabel, AiThinking, Tabs, EmptyState, Skeleton } from '../components/ui';
import { cn, fmtDate } from '../lib/utils';

const CATEGORY_LABELS = { languages: 'Languages', frontend: 'Frontend', backend: 'Backend', databases: 'Databases', cloudDevops: 'Cloud & DevOps', aiMl: 'AI / ML', tools: 'Tools & Practices', soft: 'Soft skills' };
const PRIORITY_TONE = { high: 'red', medium: 'amber', low: 'neutral' };

function Uploader({ onDone }) {
  const [mode, setMode] = useState('upload');
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState('');
  const inputRef = useRef();

  const upload = async (file) => {
    if (!file) return;
    if (!/\.(pdf|docx)$/i.test(file.name)) return toast.error('Please upload a PDF or DOCX file');
    if (file.size > 5 * 1024 * 1024) return toast.error('File too large (max 5 MB)');
    const fd = new FormData();
    fd.append('resume', file);
    setBusy(true);
    try {
      const { data } = await api.post('/resumes/upload', fd);
      toast.success('Resume analysed!');
      onDone(data.resume);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const submitText = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/resumes/text', { text });
      toast.success('Resume analysed!');
      onDone(data.resume);
      setText('');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  if (busy) return <Card><AiThinking label="Parsing your resume, mapping skills and scoring roles" /></Card>;

  return (
    <Card className="p-6">
      <div className="mb-5 flex items-center justify-between">
        <Tabs tabs={[{ value: 'upload', label: 'Upload file' }, { value: 'paste', label: 'Paste text' }]} value={mode} onChange={setMode} />
      </div>
      {mode === 'upload' ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files[0]); }}
          onClick={() => inputRef.current.click()}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current.click()}
          role="button"
          tabIndex={0}
          className={cn('group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-16 text-center transition', drag ? 'border-saffron bg-saffron/[0.06]' : 'border-white/10 hover:border-white/25 hover:bg-white/[0.02]')}
        >
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand/10 ring-brand transition group-hover:scale-105">
            <UploadCloud className="h-7 w-7 text-saffron" />
          </div>
          <p className="text-base font-semibold text-white">Drop your resume here, or click to browse</p>
          <p className="mt-1 text-sm text-slate-400">PDF or DOCX · up to 5 MB · text-based (not scanned)</p>
          <input ref={inputRef} type="file" accept=".pdf,.docx" hidden onChange={(e) => upload(e.target.files[0])} />
        </div>
      ) : (
        <div className="space-y-3">
          <textarea className="field min-h-64 font-mono text-xs" placeholder="Paste the full text of your resume…" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">{text.length} characters (min 200)</span>
            <Button icon={ClipboardPaste} onClick={submitText} disabled={text.length < 200}>Analyse text</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function ResumeReport({ resume }) {
  const a = resume.analysis;
  const p = resume.parsed;
  const isAI = a.source === 'ai';
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="flex flex-col items-center text-center">
          <ScoreRing value={a.overallScore} size={170} stroke={12} label="Resume score" />
          <div className="mt-2"><DataLabel kind="computed" /></div>
          <div className="mt-6 w-full space-y-3 text-left">
            {Object.entries(a.scoreBreakdown || {}).map(([k, v]) => <Progress key={k} value={v} label={k[0].toUpperCase() + k.slice(1)} />)}
          </div>
        </Card>
        <Card>
          <CardTitle icon={FileText} action={<DataLabel kind={isAI ? 'ai' : 'rules'} />}>Professional summary</CardTitle>
          <p className="text-[15px] leading-relaxed text-slate-300">{a.summary}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {a.seniority && <Badge tone="orange">{a.seniority}</Badge>}
            {p.experienceYears > 0 && <Badge tone="violet">~{p.experienceYears} yrs experience</Badge>}
            {(a.domain || []).map((d) => <Badge key={d}>{d}</Badge>)}
          </div>
          <div className="mt-5 grid gap-2 text-sm sm:grid-cols-3">
            <p className="flex items-center gap-2 truncate text-slate-400"><Mail className="h-4 w-4 shrink-0" />{p.email || <span className="text-rose-300">No email found</span>}</p>
            <p className="flex items-center gap-2 truncate text-slate-400"><Phone className="h-4 w-4 shrink-0" />{p.phone || <span className="text-rose-300">No phone found</span>}</p>
            <p className="flex items-center gap-2 truncate text-slate-400"><Link2 className="h-4 w-4 shrink-0" />{p.links?.length ? `${p.links.length} link(s)` : <span className="text-rose-300">No links</span>}</p>
          </div>
          {p.missingSections?.length > 0 && (
            <div className="mt-5 rounded-xl border border-rose-500/20 bg-rose-500/[0.05] p-3 text-sm text-rose-200">
              <AlertCircle className="mr-1.5 inline h-4 w-4" /> Missing sections: <strong>{p.missingSections.join(', ')}</strong>
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/app/careers"><Button size="sm" icon={Compass}>See career matches</Button></Link>
            <Link to="/app/ats"><Button size="sm" variant="secondary" icon={ScanSearch}>Check against a JD</Button></Link>
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle icon={Code2} action={<DataLabel kind="computed" />}>Detected skills</CardTitle>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {Object.entries(CATEGORY_LABELS).filter(([k]) => p.skills?.[k]?.length).map(([k, label]) => (
            <div key={k}>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
              <div className="flex flex-wrap gap-1.5">{p.skills[k].map((s) => <Chip key={s}>{s}</Chip>)}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={CheckCircle2}>Strengths</CardTitle>
          <ul className="space-y-2.5">
            {a.strengths.map((s) => (
              <li key={s} className="flex gap-2.5 text-sm text-slate-300"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{s}</li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardTitle icon={AlertCircle}>Weaknesses</CardTitle>
          <ul className="space-y-2.5">
            {a.weaknesses.length ? a.weaknesses.map((s) => (
              <li key={s} className="flex gap-2.5 text-sm text-slate-300"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />{s}</li>
            )) : <li className="text-sm text-slate-500">No major weaknesses detected.</li>}
          </ul>
        </Card>
      </div>

      <Card>
        <CardTitle icon={Lightbulb} action={<DataLabel kind={isAI ? 'ai' : 'rules'} />}>Suggested improvements</CardTitle>
        <div className="grid gap-3 md:grid-cols-2">
          {a.improvements.map((imp, i) => (
            <m.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="mb-1.5 flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-white">{imp.title}</p>
                <Badge tone={PRIORITY_TONE[imp.priority]}>{imp.priority}</Badge>
              </div>
              <p className="text-sm text-slate-400">{imp.detail}</p>
            </m.div>
          ))}
        </div>
      </Card>

      {(a.experience?.length > 0 || a.projects?.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {a.experience?.length > 0 && (
            <Card>
              <CardTitle icon={Briefcase} action={<DataLabel kind="ai" />}>Experience</CardTitle>
              <div className="space-y-4 border-l border-white/10 pl-4">
                {a.experience.map((e, i) => (
                  <div key={i} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand" />
                    <p className="text-sm font-semibold text-white">{e.role} <span className="font-normal text-slate-400">@ {e.company}</span></p>
                    <p className="text-xs text-slate-500">{e.duration}</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-400">{e.highlights.slice(0, 3).map((h) => <li key={h}>{h}</li>)}</ul>
                  </div>
                ))}
              </div>
            </Card>
          )}
          {a.projects?.length > 0 && (
            <Card>
              <CardTitle icon={Code2} action={<DataLabel kind="ai" />}>Projects</CardTitle>
              <div className="space-y-3">
                {a.projects.map((pr, i) => (
                  <div key={i} className="rounded-xl bg-white/[0.03] p-3">
                    <p className="text-sm font-semibold text-white">{pr.name}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">{pr.stack.map((s) => <Chip key={s} className="py-0.5 text-[11px]">{s}</Chip>)}</div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      <Card>
        <CardTitle icon={MessageCircleQuestion} action={<DataLabel kind="predicted" />}>Questions interviewers will likely ask about your resume</CardTitle>
        <div className="grid gap-3 md:grid-cols-2">
          {a.projectQuestions.map((q, i) => (
            <div key={i} className="rounded-xl border border-white/[0.06] p-4">
              <p className="text-sm font-medium text-white"><span className="mr-2 font-display text-saffron">Q{i + 1}</span>{q.question}</p>
              {q.why && <p className="mt-1.5 text-xs text-slate-500">{q.why}</p>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function ResumeAnalyzer() {
  const { user, setUser } = useAuth();
  const [resume, setResume] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);

  const loadVersions = useCallback(() => api.get('/resumes').then((r) => setVersions(r.data.resumes)), []);

  useEffect(() => {
    Promise.all([api.get('/resumes/active'), loadVersions()]).then(([r]) => {
      setResume(r.data.resume);
      setLoading(false);
    });
  }, [loadVersions]);

  const onDone = (r) => {
    setResume(r);
    setShowUpload(false);
    setUser({ ...user, activeResume: r._id });
    loadVersions();
  };

  const activate = async (id) => {
    const { data } = await api.post(`/resumes/${id}/activate`);
    setResume(data.resume);
    setUser({ ...user, activeResume: id });
    toast.success('Active resume switched');
  };

  const remove = async (id) => {
    if (!confirm('Delete this resume version?')) return;
    await api.delete(`/resumes/${id}`);
    const r = await api.get('/resumes/active');
    setResume(r.data.resume);
    loadVersions();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Resume Intelligence"
        title="Resume Analyzer"
        subtitle="Upload your resume to extract skills, score its impact and structure, and find what to improve, all in about 30 seconds."
        actions={resume && !showUpload && <Button icon={UploadCloud} onClick={() => setShowUpload(true)}>Upload new version</Button>}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_260px]">
        <div className="min-w-0">
          {loading ? <Skeleton className="h-96" /> : !resume || showUpload ? (
            <div className="space-y-3">
              <Uploader onDone={onDone} />
              {showUpload && <Button variant="ghost" size="sm" onClick={() => setShowUpload(false)}>Cancel</Button>}
            </div>
          ) : <ResumeReport resume={resume} />}
        </div>
        <aside>
          <Card className="sticky top-24">
            <CardTitle icon={History}>Versions</CardTitle>
            {versions.length ? (
              <div className="space-y-2">
                {versions.map((v) => {
                  const active = resume?._id === v._id;
                  return (
                    <div key={v._id} className={cn('group rounded-xl border p-3 transition', active ? 'border-saffron/30 bg-saffron/[0.05]' : 'border-white/[0.06] hover:bg-white/[0.03]')}>
                      <button className="w-full text-left" onClick={() => !active && activate(v._id)}>
                        <p className="flex items-center gap-1.5 truncate text-sm font-medium text-white">{active && <Star className="h-3.5 w-3.5 shrink-0 fill-saffron text-saffron" />}{v.label}</p>
                        <p className="text-[11px] text-slate-500">{fmtDate(v.createdAt)} · score {v.analysis?.overallScore}</p>
                      </button>
                      <button onClick={() => remove(v._id)} className="mt-1 hidden text-[11px] text-slate-500 hover:text-rose-300 group-hover:inline-flex group-hover:items-center group-hover:gap-1"><Trash2 className="h-3 w-3" />Delete</button>
                    </div>
                  );
                })}
              </div>
            ) : <EmptyState title="No versions" description="Your uploads appear here." />}
          </Card>
        </aside>
      </div>
    </div>
  );
}
