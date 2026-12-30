import { useState } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { LineChart as LineIcon, ScanSearch, Mic, BookOpenCheck, KanbanSquare, Target, Trophy, Table2 } from 'lucide-react';
import { useApi } from '../lib/useApi';
import { Card, CardTitle, PageHeader, PageLoader, Stat, EmptyState, ScoreRing, Tabs } from '../components/ui';
import ChartTooltip, { axisProps, gridProps, SERIES } from '../components/ChartTooltip';
import { COLUMNS } from './Tracker';
import { fmtDate } from '../lib/utils';

const legendFmt = (v) => <span className="text-xs text-slate-300">{v}</span>;

function ChartOrTable({ view, chart, rows, cols }) {
  if (view === 'chart') return chart;
  return (
    <div className="max-h-64 overflow-auto">
      <table className="w-full text-left text-sm">
        <thead className="sticky top-0 bg-ink-900 text-xs uppercase tracking-wider text-slate-500"><tr>{cols.map((c) => <th key={c.key} className="px-2 py-2 font-medium">{c.label}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/[0.05]">
          {rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c.key} className="px-2 py-2 text-slate-300">{r[c.key] ?? '—'}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export default function Analytics() {
  const { data: d } = useApi('/dashboard'); // shares the Dashboard's cached response
  const [view, setView] = useState('chart');
  if (!d) return <PageLoader />;

  const ats = d.ats.history.map((h) => ({ date: fmtDate(h.date, { day: 'numeric', month: 'short' }), score: h.score, job: h.label }));
  const mock = d.interviews.history.map((h) => ({ date: fmtDate(h.date, { day: 'numeric', month: 'short' }), type: h.type, Technical: h.technical, Communication: h.communication }));
  const topics = d.prep.topicProgress.map((t) => ({ topic: t.topic.length > 22 ? `${t.topic.slice(0, 20)}…` : t.topic, full: t.topic, Solved: t.solved, Remaining: t.total - t.solved }));
  const pipeline = d.applications.pipeline.map((p) => ({ stage: COLUMNS.find((c) => c.id === p.status)?.label, count: p.count }));
  const responded = d.applications.pipeline.filter((p) => ['shortlisted', 'interview', 'offer'].includes(p.status)).reduce((s, p) => s + p.count, 0);
  const applied = d.applications.total - (d.applications.pipeline.find((p) => p.status === 'wishlist')?.count || 0);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Insights" title="Analytics" subtitle="Your preparation, resume quality and interview performance over time." actions={<Tabs tabs={[{ value: 'chart', label: 'Charts' }, { value: 'table', label: 'Tables' }]} value={view} onChange={setView} />} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Target} label="Overall readiness" value={`${d.readiness}%`} hint="Average of resume, ATS, prep & mock" />
        <Stat icon={BookOpenCheck} label="Questions solved" value={`${d.prep.solved}/${d.prep.questions}`} hint={`${d.prep.attempted} attempted`} accent="violet" />
        <Stat icon={Mic} label="Mock interviews" value={d.interviews.count} hint={d.interviews.average != null ? `Avg score ${d.interviews.average}` : 'None yet'} accent="rose" />
        <Stat icon={KanbanSquare} label="Response rate" value={applied ? `${Math.round((responded / applied) * 100)}%` : '—'} hint={`${responded} of ${applied} applications progressed`} accent="mint" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle icon={ScanSearch}>ATS score history</CardTitle>
          {ats.length ? (
            <ChartOrTable view={view} rows={ats} cols={[{ key: 'date', label: 'Date' }, { key: 'job', label: 'Job' }, { key: 'score', label: 'Score' }]} chart={
              <div className="h-64"><ResponsiveContainer>
                <LineChart data={ats} margin={{ left: -20, right: 12, top: 8 }}>
                  <CartesianGrid {...gridProps} /><XAxis dataKey="date" {...axisProps} /><YAxis domain={[0, 100]} {...axisProps} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(255 255 255 / 0.15)' }} />
                  <Line type="monotone" dataKey="score" name="ATS score" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4, fill: '#11131c', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer></div>
            } />
          ) : <EmptyState icon={ScanSearch} title="No ATS checks yet" />}
        </Card>

        <Card>
          <CardTitle icon={Mic}>Mock interview: technical vs communication</CardTitle>
          {mock.length ? (
            <ChartOrTable view={view} rows={mock} cols={[{ key: 'date', label: 'Date' }, { key: 'type', label: 'Type' }, { key: 'Technical', label: 'Technical' }, { key: 'Communication', label: 'Communication' }]} chart={
              <div className="h-64"><ResponsiveContainer>
                <LineChart data={mock} margin={{ left: -20, right: 12, top: 8 }}>
                  <CartesianGrid {...gridProps} /><XAxis dataKey="date" {...axisProps} /><YAxis domain={[0, 100]} {...axisProps} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(255 255 255 / 0.15)' }} />
                  <Legend formatter={legendFmt} iconType="circle" iconSize={8} />
                  <Line type="monotone" dataKey="Technical" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 4, fill: '#11131c', strokeWidth: 2 }} />
                  <Line type="monotone" dataKey="Communication" stroke={SERIES[2]} strokeWidth={2} dot={{ r: 4, fill: '#11131c', strokeWidth: 2 }} />
                </LineChart>
              </ResponsiveContainer></div>
            } />
          ) : <EmptyState icon={Mic} title="No completed interviews yet" />}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardTitle icon={BookOpenCheck}>Topic-wise progress</CardTitle>
          {topics.length ? (
            <ChartOrTable view={view} rows={topics.map((t) => ({ ...t, topic: t.full }))} cols={[{ key: 'topic', label: 'Topic' }, { key: 'Solved', label: 'Solved' }, { key: 'Remaining', label: 'Remaining' }]} chart={
              <div style={{ height: Math.max(220, topics.length * 34) }}><ResponsiveContainer>
                <BarChart data={topics} layout="vertical" margin={{ left: 10, right: 12 }}>
                  <CartesianGrid {...gridProps} horizontal={false} vertical />
                  <XAxis type="number" allowDecimals={false} {...axisProps} />
                  <YAxis type="category" dataKey="topic" width={150} {...axisProps} tick={{ fill: '#cbd5e1', fontSize: 11 }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(255 255 255 / 0.04)' }} />
                  <Legend formatter={legendFmt} iconType="circle" iconSize={8} />
                  <Bar dataKey="Solved" stackId="a" fill={SERIES[2]} stroke="#11131c" strokeWidth={2} barSize={16} />
                  <Bar dataKey="Remaining" stackId="a" fill="#334155" stroke="#11131c" strokeWidth={2} radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer></div>
            } />
          ) : <EmptyState icon={BookOpenCheck} title="No prep plans yet" />}
        </Card>

        <Card>
          <CardTitle icon={KanbanSquare}>Application funnel</CardTitle>
          {d.applications.total ? (
            <ChartOrTable view={view} rows={pipeline} cols={[{ key: 'stage', label: 'Stage' }, { key: 'count', label: 'Applications' }]} chart={
              <div className="h-64"><ResponsiveContainer>
                <BarChart data={pipeline} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid {...gridProps} /><XAxis dataKey="stage" {...axisProps} interval={0} fontSize={10} /><YAxis allowDecimals={false} {...axisProps} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(255 255 255 / 0.04)' }} />
                  <Bar dataKey="count" name="Applications" fill={SERIES[0]} radius={[4, 4, 0, 0]} barSize={26} />
                </BarChart>
              </ResponsiveContainer></div>
            } />
          ) : <EmptyState icon={KanbanSquare} title="No applications tracked" />}
        </Card>
      </div>

      {d.resume && (
        <Card>
          <CardTitle icon={Trophy}>Resume quality breakdown</CardTitle>
          <div className="flex flex-wrap items-center justify-around gap-6">
            <ScoreRing value={d.resume.score} size={130} label="Overall" />
            {Object.entries(d.resume.breakdown || {}).map(([k, v]) => <ScoreRing key={k} value={v} size={100} stroke={8} label={k} />)}
          </div>
        </Card>
      )}
      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-600"><LineIcon className="h-3 w-3" /> Switch to <Table2 className="h-3 w-3" /> Tables above for an accessible view of every chart.</p>
    </div>
  );
}
