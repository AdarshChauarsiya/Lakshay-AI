import { useState } from 'react';
import toast from 'react-hot-toast';
import { Save, User, Target, MapPin, X } from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../store/auth';
import { Card, CardTitle, PageHeader, Button, Field } from '../components/ui';
import { toInputDate } from '../lib/utils';

const ROLE_OPTIONS = ['Backend Developer / SDE 1', 'Full Stack Developer', 'AI Engineer', 'AI Backend Engineer', 'Frontend Developer', 'DevOps Engineer', 'Data Engineer', 'QA / SDET Engineer'];

function TagInput({ value, onChange, placeholder, suggestions = [] }) {
  const [draft, setDraft] = useState('');
  const add = (v) => {
    const t = v.trim();
    if (t && !value.includes(t)) onChange([...value, t]);
    setDraft('');
  };
  return (
    <div>
      <div className="field flex min-h-11 flex-wrap items-center gap-1.5 py-1.5">
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-lg bg-saffron/15 px-2 py-0.5 text-xs text-orange-200">
            {t}<button type="button" onClick={() => onChange(value.filter((x) => x !== t))} aria-label={`Remove ${t}`}><X className="h-3 w-3" /></button>
          </span>
        ))}
        <input className="min-w-24 flex-1 bg-transparent text-sm outline-none" placeholder={placeholder} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(draft); } }} onBlur={() => draft && add(draft)} />
      </div>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.filter((s) => !value.includes(s)).map((s) => <button type="button" key={s} onClick={() => add(s)} className="rounded-lg border border-white/10 px-2 py-0.5 text-[11px] text-slate-400 hover:border-saffron/40 hover:text-white">+ {s}</button>)}
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  const { user, setUser } = useAuth();
  const [f, setF] = useState({
    name: user.name || '', headline: user.headline || '', currentRole: user.currentRole || '', education: user.education || '',
    experienceYears: user.experienceYears ?? 0, targetRoles: user.targetRoles || [], preferredLocations: user.preferredLocations || [],
    targetSalaryLpa: user.targetSalaryLpa ?? '', noticePeriodDays: user.noticePeriodDays ?? '', interviewDate: toInputDate(user.interviewDate),
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...f, targetSalaryLpa: f.targetSalaryLpa === '' ? null : f.targetSalaryLpa, noticePeriodDays: f.noticePeriodDays === '' ? null : f.noticePeriodDays, interviewDate: f.interviewDate || null };
      const { data } = await api.patch('/users/me', payload);
      setUser(data.user);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Settings" title="Profile & preferences" subtitle="Helps लक्ष्यAI personalise recommendations, prep plans and assistant answers." actions={<Button type="submit" icon={Save} loading={busy}>Save</Button>} />
      <div className="space-y-6">
        <Card>
          <CardTitle icon={User}>About you</CardTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><input className="field" value={f.name} onChange={set('name')} required minLength={2} /></Field>
            <Field label="Email"><input className="field opacity-60" value={user.email} disabled /></Field>
            <Field label="Headline"><input className="field" placeholder="Backend engineer · Node.js · MongoDB" value={f.headline} onChange={set('headline')} /></Field>
            <Field label="Current role"><input className="field" value={f.currentRole} onChange={set('currentRole')} /></Field>
            <Field label="Education"><input className="field" placeholder="B.Tech CSE, 2024" value={f.education} onChange={set('education')} /></Field>
            <Field label="Years of experience"><input type="number" min={0} max={50} step={0.5} className="field" value={f.experienceYears} onChange={set('experienceYears')} /></Field>
          </div>
        </Card>
        <Card>
          <CardTitle icon={Target}>Career goals</CardTitle>
          <div className="space-y-4">
            <Field label="Target roles"><TagInput value={f.targetRoles} onChange={(targetRoles) => setF({ ...f, targetRoles })} placeholder="Type and press Enter" suggestions={ROLE_OPTIONS} /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Target salary (LPA)"><input type="number" min={0} className="field" value={f.targetSalaryLpa} onChange={set('targetSalaryLpa')} /></Field>
              <Field label="Notice period (days)"><input type="number" min={0} max={180} className="field" value={f.noticePeriodDays} onChange={set('noticePeriodDays')} /></Field>
              <Field label="Next interview date"><input type="date" className="field" value={f.interviewDate} onChange={set('interviewDate')} /></Field>
            </div>
          </div>
        </Card>
        <Card>
          <CardTitle icon={MapPin}>Preferred locations</CardTitle>
          <TagInput value={f.preferredLocations} onChange={(preferredLocations) => setF({ ...f, preferredLocations })} placeholder="Add a city" suggestions={['Bengaluru', 'Hyderabad', 'Pune', 'Gurugram', 'Noida', 'Mumbai', 'Chennai', 'Remote']} />
        </Card>
      </div>
    </form>
  );
}
