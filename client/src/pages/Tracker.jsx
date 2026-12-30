import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import toast from 'react-hot-toast';
import { Plus, MapPin, CalendarClock, ExternalLink, Trash2, KanbanSquare, IndianRupee, BookOpenCheck, Clock } from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { useApi } from '../lib/useApi';
import { PageHeader, Button, Modal, Field, PageLoader, Badge } from '../components/ui';
import { cn, fmtDate, toInputDate, daysUntil } from '../lib/utils';

export const COLUMNS = [
  { id: 'wishlist', label: 'Wishlist', dot: 'bg-slate-400' },
  { id: 'applied', label: 'Applied', dot: 'bg-sky-400' },
  { id: 'shortlisted', label: 'Shortlisted', dot: 'bg-violet-400' },
  { id: 'interview', label: 'Interview', dot: 'bg-amber-400' },
  { id: 'offer', label: 'Offer', dot: 'bg-emerald-400' },
  { id: 'rejected', label: 'Rejected', dot: 'bg-rose-400' },
];

const EMPTY = { company: '', role: '', status: 'applied', location: '', salary: '', jobUrl: '', interviewDate: '', notes: '', jobDescription: '', recruiter: { name: '', email: '', phone: '' } };

function AppForm({ initial, onSaved, onDelete }) {
  const [f, setF] = useState(() => ({ ...EMPTY, ...initial, recruiter: { ...EMPTY.recruiter, ...initial?.recruiter }, interviewDate: toInputDate(initial?.interviewDate) }));
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setR = (k) => (e) => setF({ ...f, recruiter: { ...f.recruiter, [k]: e.target.value } });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = { ...f, interviewDate: f.interviewDate || null };
      delete payload._id; delete payload.user; delete payload.history; delete payload.createdAt; delete payload.updatedAt; delete payload.__v; delete payload.prepPlan;
      // Never overwrite a stored JD with an empty field if the full record wasn't loaded.
      if (initial?._id && initial.jobDescription === undefined && !f.jobDescription) delete payload.jobDescription;
      const { data } = initial?._id ? await api.patch(`/applications/${initial._id}`, payload) : await api.post('/applications', payload);
      onSaved(data.application);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company *"><input className="field" value={f.company} onChange={set('company')} required /></Field>
        <Field label="Role *"><input className="field" value={f.role} onChange={set('role')} required /></Field>
        <Field label="Status">
          <select className="field" value={f.status} onChange={set('status')}>{COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
        </Field>
        <Field label="Interview date"><input type="date" className="field" value={f.interviewDate} onChange={set('interviewDate')} /></Field>
        <Field label="Location"><input className="field" value={f.location} onChange={set('location')} placeholder="Bengaluru / Remote" /></Field>
        <Field label="Salary / CTC"><input className="field" value={f.salary} onChange={set('salary')} placeholder="12 LPA" /></Field>
      </div>
      <Field label="Job URL"><input type="url" className="field" value={f.jobUrl} onChange={set('jobUrl')} placeholder="https://…" /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Recruiter"><input className="field" value={f.recruiter.name} onChange={setR('name')} /></Field>
        <Field label="Recruiter email"><input className="field" value={f.recruiter.email} onChange={setR('email')} /></Field>
        <Field label="Recruiter phone"><input className="field" value={f.recruiter.phone} onChange={setR('phone')} /></Field>
      </div>
      <Field label="Job description"><textarea className="field min-h-20" value={f.jobDescription} onChange={set('jobDescription')} /></Field>
      <Field label="Notes"><textarea className="field min-h-20" value={f.notes} onChange={set('notes')} /></Field>
      {initial?.history?.length > 0 && (
        <div>
          <p className="label">History</p>
          <div className="flex flex-wrap gap-2">{initial.history.map((h, i) => <Badge key={i} icon={Clock}>{h.status} · {fmtDate(h.at, { day: 'numeric', month: 'short' })}</Badge>)}</div>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <div className="flex gap-2">
          {initial?._id && <Button type="button" variant="danger" size="sm" icon={Trash2} onClick={onDelete}>Delete</Button>}
          {initial?.prepPlan && <Button type="button" variant="secondary" size="sm" icon={BookOpenCheck} onClick={() => navigate(`/app/prep/${initial.prepPlan}`)}>Prep plan</Button>}
        </div>
        <Button type="submit" loading={busy}>{initial?._id ? 'Save changes' : 'Add application'}</Button>
      </div>
    </form>
  );
}

export default function Tracker() {
  const { data, mutate } = useApi('/applications');
  const apps = data?.applications;
  const setApps = (next) => mutate((d) => ({ ...d, applications: typeof next === 'function' ? next(d.applications) : next }));
  const [editing, setEditing] = useState(null); // null | {} (new) | app
  const [dragOver, setDragOver] = useState(null);

  // The board list omits large job descriptions; fetch the full record when opening a card.
  const openCard = async (a) => {
    setEditing(a);
    try {
      const { data: full } = await api.get(`/applications/${a._id}`);
      setEditing((cur) => (cur?._id === a._id ? full.application : cur));
    } catch {
      /* keep the summary version */
    }
  };
  if (!apps) return <PageLoader />;

  const move = async (id, status) => {
    const prev = apps;
    setApps(apps.map((a) => (a._id === id ? { ...a, status } : a)));
    try {
      const { data } = await api.patch(`/applications/${id}`, { status });
      setApps((cur) => cur.map((a) => (a._id === id ? data.application : a)));
      if (status === 'offer') toast.success('🎉 Congratulations on the offer!');
    } catch (err) {
      setApps(prev);
      toast.error(errMsg(err));
    }
  };

  const onSaved = (app) => {
    setApps((cur) => (cur.some((a) => a._id === app._id) ? cur.map((a) => (a._id === app._id ? app : a)) : [app, ...cur]));
    setEditing(null);
    toast.success('Saved');
  };
  const onDelete = async () => {
    if (!confirm('Delete this application?')) return;
    await api.delete(`/applications/${editing._id}`);
    setApps(apps.filter((a) => a._id !== editing._id));
    setEditing(null);
  };

  return (
    <div>
      <PageHeader eyebrow="Track" title="Application Tracker" subtitle="Drag cards between columns as your applications move forward. Every status change is recorded." actions={<Button icon={Plus} onClick={() => setEditing({})}>Add application</Button>} />
      {!apps.length && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
          <KanbanSquare className="h-5 w-5 text-saffron" /> No applications yet. Add one, or save a job from the Job Explorer.
        </div>
      )}
      <div className="-mx-4 overflow-x-auto px-4 pb-4">
        <div className="grid min-w-[1100px] grid-cols-6 gap-3">
          {COLUMNS.map((col) => {
            const items = apps.filter((a) => a.status === col.id);
            return (
              <div
                key={col.id}
                onDragOver={(e) => { e.preventDefault(); setDragOver(col.id); }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(e) => { e.preventDefault(); setDragOver(null); const id = e.dataTransfer.getData('text/plain'); if (id && apps.find((a) => a._id === id)?.status !== col.id) move(id, col.id); }}
                className={cn('min-h-[60vh] rounded-2xl border p-2 transition', dragOver === col.id ? 'border-saffron/40 bg-saffron/[0.04]' : 'border-white/[0.05] bg-white/[0.015]')}
              >
                <div className="mb-2 flex items-center justify-between px-2 py-1.5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-white"><span className={cn('h-2 w-2 rounded-full', col.dot)} />{col.label}</p>
                  <span className="rounded-md bg-white/[0.06] px-1.5 text-xs text-slate-400">{items.length}</span>
                </div>
                <div className="space-y-2">
                  {items.map((a) => {
                    const d = daysUntil(a.interviewDate);
                    return (
                      <m.div
                        layout
                        key={a._id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', a._id)}
                        onClick={() => openCard(a)}
                        className="glass cursor-grab p-3 transition hover:border-white/20 active:cursor-grabbing"
                      >
                        <p className="truncate text-sm font-semibold text-white">{a.company}</p>
                        <p className="truncate text-xs text-slate-400">{a.role}</p>
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                          {a.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{a.location}</span>}
                          {a.salary && <span className="flex items-center gap-0.5"><IndianRupee className="h-3 w-3" />{a.salary}</span>}
                        </div>
                        {a.interviewDate && (
                          <p className={cn('mt-2 flex items-center gap-1 text-[11px]', d != null && d >= 0 && d <= 3 ? 'text-amber-300' : 'text-slate-400')}>
                            <CalendarClock className="h-3 w-3" />{fmtDate(a.interviewDate, { day: 'numeric', month: 'short' })}{d != null && d >= 0 && ` · in ${d}d`}
                          </p>
                        )}
                        {a.jobUrl && (
                          <a href={a.jobUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="mt-2 inline-flex items-center gap-1 text-[11px] text-saffron hover:underline">
                            <ExternalLink className="h-3 w-3" />Posting
                          </a>
                        )}
                      </m.div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?._id ? `${editing.company} · ${editing.role}` : 'Add application'} wide>
        {editing && <AppForm key={`${editing._id || 'new'}-${editing.jobDescription !== undefined}`} initial={editing} onSaved={onSaved} onDelete={onDelete} />}
      </Modal>
    </div>
  );
}
