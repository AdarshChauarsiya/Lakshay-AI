import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { m } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Building2, Search, ArrowLeft, Layers, MessageCircleQuestion, Gauge, Users, Target, ExternalLink, BookOpenCheck } from 'lucide-react';
import { useApi } from '../lib/useApi';
import { Card, CardTitle, PageHeader, Button, Badge, DataLabel, labelFromText, EmptyState, PageLoader, Stat } from '../components/ui';
import ChartTooltip, { axisProps, gridProps, SERIES } from '../components/ChartTooltip';
import { ExperienceCard, Difficulty } from './Community';
import { fmtDate, timeAgo } from '../lib/utils';

function CompanyDetail({ name }) {
  const { data: d, error } = useApi(`/experiences/companies/${encodeURIComponent(name)}`);
  if (error) return <EmptyState icon={Building2} title="No data for this company yet" action={<Link to="/app/community"><Button>Share an experience</Button></Link>} />;
  if (!d) return <PageLoader />;

  return (
    <div className="space-y-6">
      <Link to="/app/companies"><Button variant="ghost" size="sm" icon={ArrowLeft}>All companies</Button></Link>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-2xl font-bold text-white">{d.company[0]}</div>
        <div>
          <h1 className="text-3xl font-bold">{d.company}</h1>
          <p className="text-sm text-slate-400">Interview intelligence from {d.total} reported experience{d.total > 1 && 's'}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} label="Experiences" value={d.total} />
        <Stat icon={Gauge} label="Avg difficulty" value={`${d.avgDifficulty}/5`} accent="rose" />
        <Stat icon={Target} label="Reported selection rate" value={`${d.selectionRate}%`} hint="Among shared experiences only" accent="mint" />
        <Stat icon={Layers} label="Common rounds" value={d.rounds.length} hint={d.rounds.slice(0, 2).map((r) => r.name).join(', ')} accent="violet" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={Layers}>Most-reported topics</CardTitle>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={d.topics.slice(0, 8)} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid {...gridProps} horizontal={false} vertical />
                <XAxis type="number" allowDecimals={false} {...axisProps} />
                <YAxis type="category" dataKey="name" width={110} {...axisProps} tick={{ fill: '#cbd5e1', fontSize: 12 }} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(255 255 255 / 0.04)' }} />
                <Bar dataKey="count" name="Mentions" fill={SERIES[0]} radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardTitle icon={Gauge}>Difficulty distribution</CardTitle>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={d.byDifficulty.map((x) => ({ ...x, label: `${x.difficulty}/5` }))} margin={{ left: -20, right: 8 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis allowDecimals={false} {...axisProps} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(255 255 255 / 0.04)' }} />
                <Bar dataKey="count" name="Experiences" fill={SERIES[1]} radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle icon={MessageCircleQuestion} action={<Link to="/app/prep"><Button size="sm" variant="secondary" icon={BookOpenCheck}>Build a prep plan</Button></Link>}>Previously reported questions</CardTitle>
        <div className="divide-y divide-white/[0.05]">
          {d.questions.map((q, i) => (
            <div key={i} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-200">{q.question}</p>
              <div className="flex shrink-0 flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <Badge>{q.round}</Badge>
                <DataLabel kind={labelFromText(q.dataLabel)} />
                <span title={fmtDate(q.reportedAt)}>{timeAgo(q.reportedAt)}</span>
                {q.sourceUrl && <a href={q.sourceUrl} target="_blank" rel="noreferrer" className="text-saffron"><ExternalLink className="h-3 w-3" /></a>}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div>
        <h2 className="mb-4 text-xl font-bold">Experiences</h2>
        <div className="grid gap-4 lg:grid-cols-2">{d.experiences.map((e) => <ExperienceCard key={e._id} e={e} />)}</div>
      </div>
    </div>
  );
}

export default function CompanyExplorer() {
  const { name } = useParams();
  const { data } = useApi(name ? null : '/experiences/companies');
  const companies = data?.companies;
  const [q, setQ] = useState('');
  if (name) return <CompanyDetail name={decodeURIComponent(name)} />;
  if (!companies) return <PageLoader />;
  const list = companies.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader eyebrow="Company Intelligence" title="Company Explorer" subtitle="Interview rounds, frequently tested topics and difficulty patterns, gathered from reported experiences. Every data point is labelled with where it came from." />
      <div className="relative mb-6 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input className="field pl-10" placeholder="Search companies…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((c, i) => (
            <m.div key={c._id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Link to={`/app/companies/${encodeURIComponent(c.name)}`}>
                <Card hover className="h-full">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.06] text-lg font-bold text-white">{c.name[0]}</div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.count} experience{c.count > 1 && 's'} · latest {timeAgo(c.latest)}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                    <span className="flex items-center gap-2">Difficulty <Difficulty value={Math.round(c.avgDifficulty)} /></span>
                    <span>{c.selected} selected</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">{c.roles.slice(0, 3).map((r) => <Badge key={r}>{r}</Badge>)}</div>
                </Card>
              </Link>
            </m.div>
          ))}
        </div>
      ) : <EmptyState icon={Building2} title="No companies found" description="Companies appear here as the community shares experiences." action={<Link to="/app/community"><Button>Share an experience</Button></Link>} />}
    </div>
  );
}
