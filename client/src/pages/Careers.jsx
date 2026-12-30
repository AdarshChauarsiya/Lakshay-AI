import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { m, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { Server, Layers, Sparkles, Cpu, Layout, Cloud, Database, ShieldCheck, ChevronDown, IndianRupee, Route, Crown, FileText, BookOpenCheck } from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { Card, CardTitle, PageHeader, Button, ScoreRing, Chip, Badge, DataLabel, EmptyState, PageLoader, Skeleton } from '../components/ui';
import { useApi } from '../lib/useApi';

const SkillRadar = lazy(() => import('../components/charts/SkillRadar'));
import { cn } from '../lib/utils';

const ICONS = { server: Server, layers: Layers, sparkles: Sparkles, cpu: Cpu, layout: Layout, cloud: Cloud, database: Database, 'shield-check': ShieldCheck };
const CAT_LABELS = { languages: 'Languages', frontend: 'Frontend', backend: 'Backend', databases: 'Databases', cloudDevops: 'Cloud/DevOps', aiMl: 'AI/ML', tools: 'Practices' };

export default function Careers() {
  const { data } = useApi('/careers/recommendations');
  // undefined = untouched (top role open by default), null = user collapsed everything.
  const [openState, setOpen] = useState();
  const open = openState === undefined ? data?.recommendations?.[0]?.roleId : openState;
  const [creating, setCreating] = useState(null);
  const navigate = useNavigate();


  const createPlan = async (roleId) => {
    setCreating(roleId);
    try {
      const { data: d } = await api.post('/prep', { roleId, weeks: 4 });
      toast.success('Preparation plan created');
      navigate(`/app/prep/${d.plan._id}`);
    } catch (err) {
      toast.error(errMsg(err));
      setCreating(null);
    }
  };

  if (!data) return <PageLoader />;
  if (!data.recommendations.length)
    return (
      <div>
        <PageHeader eyebrow="Career Intelligence" title="Career Paths" />
        <EmptyState icon={FileText} title="Upload your resume first" description="We need your skills to calculate role compatibility." action={<Link to="/app/resume"><Button>Go to Resume Analyzer</Button></Link>} />
      </div>
    );

  const [primary, secondary] = data.recommendations;
  // Radar: share of each category's skills the user has (capped at 6 for display scale).
  const radar = Object.entries(CAT_LABELS).map(([k, label]) => ({ category: label, skills: Math.min((data.skillsByCategory?.[k] || []).length, 6) }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Career Intelligence" title="Career Paths" subtitle="Compatibility is computed from how many core (2×) and bonus (1×) skills for each role appear on your resume." />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="grid gap-4 sm:grid-cols-2">
          {[primary, secondary].filter(Boolean).map((r, i) => {
            const Icon = ICONS[r.icon] || Server;
            return (
              <Card key={r.roleId} className={cn('relative overflow-hidden', i === 0 && 'ring-brand')}>
                {i === 0 && <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand opacity-20 blur-2xl" />}
                <Badge tone={i === 0 ? 'orange' : 'violet'} icon={i === 0 ? Crown : Route}>{i === 0 ? 'Primary path' : 'Secondary path'}</Badge>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    <Icon className="mb-2 h-6 w-6 text-saffron" />
                    <h3 className="text-lg font-bold leading-tight">{r.title}</h3>
                    <p className="mt-1 flex items-center text-xs text-slate-400"><IndianRupee className="h-3 w-3" />{r.salaryLpa?.[0]}–{r.salaryLpa?.[1]} LPA typical</p>
                  </div>
                  <ScoreRing value={r.score} size={88} stroke={7} showTone={false} />
                </div>
                <p className="mt-3 text-xs text-slate-400">{r.reason}</p>
              </Card>
            );
          })}
        </div>
        <Card>
          <CardTitle action={<DataLabel kind="computed" />}>Skill profile</CardTitle>
          <Suspense fallback={<Skeleton className="h-56" />}>
            <SkillRadar data={radar} />
          </Suspense>
        </Card>
      </div>

      <div className="space-y-3">
        {data.recommendations.map((r, idx) => {
          const Icon = ICONS[r.icon] || Server;
          const isOpen = open === r.roleId;
          return (
            <m.div key={r.roleId} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }} className="glass overflow-hidden">
              <button className="flex w-full items-center gap-4 p-5 text-left" onClick={() => setOpen(isOpen ? null : r.roleId)} aria-expanded={isOpen}>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.05]"><Icon className="h-5 w-5 text-saffron" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate font-semibold text-white">{r.title}</p>
                    <span className="font-display text-lg font-bold text-white">{r.score}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <m.div className="h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${r.score}%` }} transition={{ duration: 0.9, delay: idx * 0.05 }} />
                  </div>
                </div>
                <ChevronDown className={cn('h-5 w-5 shrink-0 text-slate-500 transition', isOpen && 'rotate-180')} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="grid gap-6 border-t border-white/[0.06] p-5 lg:grid-cols-2">
                      <div className="space-y-5">
                        <p className="text-sm text-slate-300">{r.reason}</p>
                        <div>
                          <p className="label">Skills you have</p>
                          <div className="flex flex-wrap gap-1.5">{r.matchedSkills.length ? r.matchedSkills.map((s) => <Chip key={s} tone="have">✓ {s}</Chip>) : <span className="text-xs text-slate-500">None yet</span>}</div>
                        </div>
                        <div>
                          <p className="label">Skills to build</p>
                          <div className="flex flex-wrap gap-1.5">{r.missingSkills.map((s) => <Chip key={s} tone="missing">{s}{r.core?.includes(s) && <span className="ml-1 text-[10px] text-rose-400">core</span>}</Chip>)}</div>
                        </div>
                        <Button icon={BookOpenCheck} loading={creating === r.roleId} onClick={() => createPlan(r.roleId)}>Create prep plan for this role</Button>
                      </div>
                      <div>
                        <p className="label">Learning roadmap</p>
                        <ol className="relative space-y-3 border-l border-white/10 pl-5">
                          {r.roadmap?.map((step, i) => (
                            <li key={step} className="relative text-sm text-slate-300">
                              <span className="absolute -left-[29px] flex h-4 w-4 items-center justify-center rounded-full bg-ink-800 text-[9px] font-bold text-saffron ring-1 ring-saffron/40">{i + 1}</span>
                              {step}
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </m.div>
          );
        })}
      </div>
    </div>
  );
}
