import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { m } from 'motion/react';
import toast from 'react-hot-toast';
import { Search, MapPin, Briefcase, ExternalLink, BookmarkPlus, IndianRupee, Clock, KeyRound, ScanSearch, Plug } from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { Card, PageHeader, Button, Badge, Chip, DataLabel, EmptyState, Skeleton } from '../components/ui';
import { cn, fmtDate, scoreTone, timeAgo, toneText } from '../lib/utils';

const lpa = (n) => (n ? `${(n / 100000).toFixed(n >= 1000000 ? 0 : 1)}` : null);

export default function JobExplorer() {
  const [status, setStatus] = useState(null);
  const [q, setQ] = useState({ what: 'backend developer', where: '', maxDaysOld: '' });
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(new Set());

  useEffect(() => { api.get('/jobs/status').then((r) => setStatus(r.data)); }, []);

  const search = async (e, page = 1) => {
    e?.preventDefault();
    setBusy(true);
    try {
      const params = { ...q, page };
      if (!params.maxDaysOld) delete params.maxDaysOld;
      const { data } = await api.get('/jobs/search', { params });
      setRes(data);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const save = async (job) => {
    try {
      await api.post('/applications', {
        company: job.company || 'Unknown company',
        role: job.title,
        status: 'wishlist',
        location: job.location,
        jobUrl: job.url,
        jobDescription: job.description,
        salary: job.salaryMin ? `${lpa(job.salaryMin)}–${lpa(job.salaryMax)} LPA` : undefined,
      });
      setSaved(new Set(saved).add(job.id));
      toast.success('Saved to your tracker wishlist');
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Job Intelligence" title="Job Explorer" subtitle="Search live openings and see how each one matches the skills on your resume." />

      {status && !status.enabled ? (
        <Card className="p-8">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-saffron/10"><Plug className="h-6 w-6 text-saffron" /></div>
            <div className="flex-1">
              <h2 className="text-xl font-bold">Connect a job data source</h2>
              <p className="mt-1 text-sm text-slate-400">
                Job Explorer uses the Adzuna public jobs API (free developer key). Add <code className="text-saffron">ADZUNA_APP_ID</code> and <code className="text-saffron">ADZUNA_APP_KEY</code> to <code className="text-slate-300">server/.env</code> and restart the server.
              </p>
              <p className="mt-2 text-sm text-slate-400">Meanwhile, paste any job description into the ATS Analyzer to get a full match report.</p>
            </div>
            <div className="flex gap-2">
              <a href="https://developer.adzuna.com/" target="_blank" rel="noreferrer"><Button variant="secondary" icon={KeyRound}>Get a key</Button></a>
              <Link to="/app/ats"><Button icon={ScanSearch}>ATS Analyzer</Button></Link>
            </div>
          </div>
        </Card>
      ) : (
        <>
          <form onSubmit={search} className="glass mb-6 grid gap-3 p-3 md:grid-cols-[1fr_1fr_160px_auto]">
            <div className="relative"><Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input className="field pl-10" placeholder="Title, skill or company" value={q.what} onChange={(e) => setQ({ ...q, what: e.target.value })} /></div>
            <div className="relative"><MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input className="field pl-10" placeholder="City (e.g. Bengaluru)" value={q.where} onChange={(e) => setQ({ ...q, where: e.target.value })} /></div>
            <select className="field" value={q.maxDaysOld} onChange={(e) => setQ({ ...q, maxDaysOld: e.target.value })}>
              <option value="">Any time</option><option value="1">Last 24h</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
            </select>
            <Button type="submit" icon={Search} loading={busy}>Search</Button>
          </form>

          {busy && !res ? (
            <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}</div>
          ) : res ? (
            res.jobs.length ? (
              <>
                <p className="mb-3 text-sm text-slate-400">{res.total.toLocaleString('en-IN')} jobs · page {res.page} · source: Adzuna · retrieved {timeAgo(res.jobs[0].retrievedAt)}</p>
                <div className="space-y-3">
                  {res.jobs.map((j, i) => (
                    <m.div key={j.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                      <Card>
                        <div className="flex flex-col gap-4 md:flex-row md:items-start">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold text-white">{j.title}</h3>
                              <DataLabel kind="source" />
                            </div>
                            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
                              <span>{j.company}</span>
                              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{j.location}</span>
                              {j.salaryMin && <span className="flex items-center gap-0.5"><IndianRupee className="h-3.5 w-3.5" />{lpa(j.salaryMin)}–{lpa(j.salaryMax)} LPA{j.salaryPredicted && <span className="ml-1 text-[10px] text-slate-500">(estimated)</span>}</span>}
                              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{fmtDate(j.postedAt)}</span>
                            </p>
                            <p className="mt-2 line-clamp-2 text-sm text-slate-500">{j.description}</p>
                            {j.requiredSkills.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {j.matchedSkills.map((s) => <Chip key={s} tone="have">✓ {s}</Chip>)}
                                {j.missingSkills.map((s) => <Chip key={s} tone="missing">{s}</Chip>)}
                              </div>
                            )}
                          </div>
                          <div className="flex shrink-0 flex-row items-center gap-3 md:flex-col md:items-end">
                            {j.matchScore != null && (
                              <div className="text-right">
                                <p className={cn('font-display text-3xl font-bold', toneText[scoreTone(j.matchScore)])}>{j.matchScore}%</p>
                                <p className="text-[11px] text-slate-500">skill match</p>
                              </div>
                            )}
                            <div className="flex gap-2">
                              <Button size="sm" variant="secondary" icon={BookmarkPlus} onClick={() => save(j)} disabled={saved.has(j.id)}>{saved.has(j.id) ? 'Saved' : 'Save'}</Button>
                              <a href={j.url} target="_blank" rel="noreferrer"><Button size="sm" icon={ExternalLink}>Apply</Button></a>
                            </div>
                          </div>
                        </div>
                      </Card>
                    </m.div>
                  ))}
                </div>
                <div className="mt-6 flex justify-center gap-2">
                  <Button variant="secondary" size="sm" disabled={res.page <= 1 || busy} onClick={() => search(null, res.page - 1)}>Previous</Button>
                  <Button variant="secondary" size="sm" disabled={busy || res.jobs.length < 20} onClick={() => search(null, res.page + 1)}>Next</Button>
                </div>
              </>
            ) : <EmptyState icon={Search} title="No jobs found" description="Try a broader title or a different city." />
          ) : <EmptyState icon={Briefcase} title="Search for jobs" description="Every result is scored against the skills on your active resume." />}
          <p className="mt-6 text-center text-[11px] text-slate-600">Job data from Adzuna. Always verify details on the original posting. <Badge className="ml-1">Match is a skill-overlap estimate</Badge></p>
        </>
      )}
    </div>
  );
}
