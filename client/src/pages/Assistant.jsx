import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { Send, Plus, MessageSquareText, Trash2, Sparkles, Bot, User } from 'lucide-react';
import { api, errMsg } from '../lib/api';
import { useAuth } from '../store/auth';
import { Button } from '../components/ui';
import { cn, timeAgo } from '../lib/utils';

const SUGGESTIONS = [
  'Which role suits my resume best, and why?',
  'How do I improve my resume for backend roles?',
  'Make me a 14-day prep schedule for SDE 1 interviews',
  'What should I learn next to become an AI Backend Engineer?',
  'How do I answer "Tell me about yourself"?',
  'Explain the Node.js event loop like an interviewer expects',
];

export default function Assistant() {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [thread, setThread] = useState(null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const bottom = useRef();

  const loadThreads = () => api.get('/assistant/threads').then((r) => setThreads(r.data.threads));
  useEffect(() => { loadThreads(); }, []);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [thread?.messages.length, pending]);

  const open = async (id) => setThread((await api.get(`/assistant/threads/${id}`)).data.thread);
  const remove = async (id, e) => {
    e.stopPropagation();
    await api.delete(`/assistant/threads/${id}`);
    if (thread?._id === id) setThread(null);
    loadThreads();
  };

  const send = async (text = input) => {
    const message = text.trim();
    if (!message || busy) return;
    setInput('');
    setPending(message);
    setBusy(true);
    try {
      const { data } = await api.post('/assistant/chat', { threadId: thread?._id, message });
      setThread(data.thread);
      loadThreads();
    } catch (err) {
      toast.error(errMsg(err));
      setInput(message);
    } finally {
      setPending(null);
      setBusy(false);
    }
  };

  const messages = thread?.messages || [];

  return (
    <div className="-my-4 grid h-[calc(100vh-8rem)] gap-4 lg:grid-cols-[260px_1fr]">
      <aside className="glass hidden flex-col p-3 lg:flex">
        <Button variant="secondary" icon={Plus} onClick={() => setThread(null)} className="mb-3 w-full">New chat</Button>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {threads.map((t) => (
            <div key={t._id} role="button" tabIndex={0} onClick={() => open(t._id)} onKeyDown={(e) => e.key === 'Enter' && open(t._id)} className={cn('group flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm transition', thread?._id === t._id ? 'bg-white/[0.07] text-white' : 'text-slate-400 hover:bg-white/[0.04]')}>
              <MessageSquareText className="h-4 w-4 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="truncate">{t.title}</p>
                <p className="text-[10px] text-slate-600">{timeAgo(t.updatedAt)}</p>
              </div>
              <button onClick={(e) => remove(t._id, e)} className="hidden text-slate-500 hover:text-rose-300 group-hover:block" aria-label="Delete conversation"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
          {!threads.length && <p className="px-3 py-2 text-xs text-slate-600">No conversations yet</p>}
        </div>
      </aside>

      <section className="glass flex min-h-0 flex-col">
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {!messages.length && !pending ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand shadow-[0_20px_50px_-15px_rgb(255_77_141_/_0.6)]"><Sparkles className="h-7 w-7 text-white" /></div>
              <h1 className="text-2xl font-bold md:text-3xl">How can I help, {user?.name?.split(' ')[0]}?</h1>
              <p className="mt-2 text-sm text-slate-400">I know your resume, skill gaps and target roles. Ask me anything about your career or interviews.</p>
              <div className="mt-8 grid w-full gap-2 sm:grid-cols-2">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-left text-sm text-slate-300 transition hover:border-saffron/30 hover:bg-white/[0.04]">{s}</button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6">
              {[...messages, ...(pending ? [{ role: 'user', content: pending }] : [])].map((m, i) => (
                <div key={i} className={cn('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
                  <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', m.role === 'user' ? 'bg-white/10' : 'bg-brand')}>
                    {m.role === 'user' ? <User className="h-4 w-4 text-slate-300" /> : <Bot className="h-4 w-4 text-white" />}
                  </div>
                  <div className={cn('max-w-[85%] rounded-2xl px-4 py-3', m.role === 'user' ? 'rounded-tr-sm bg-white/[0.07] text-sm text-slate-100' : 'rounded-tl-sm border border-white/[0.06] bg-white/[0.02]')}>
                    {m.role === 'user' ? <p className="whitespace-pre-wrap">{m.content}</p> : <div className="prose-chat"><ReactMarkdown>{m.content}</ReactMarkdown></div>}
                  </div>
                </div>
              ))}
              {pending && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand"><Bot className="h-4 w-4 text-white" /></div>
                  <div className="flex items-center gap-1 rounded-2xl border border-white/[0.06] px-4 py-3">
                    {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-saffron" style={{ animationDelay: `${d * 0.15}s` }} />)}
                  </div>
                </div>
              )}
              <div ref={bottom} />
            </div>
          )}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t border-white/[0.06] p-3 md:p-4">
          <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-white/10 bg-ink-900/80 p-2 focus-within:border-saffron/50">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="Ask about careers, resumes, interviews…"
              className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-slate-500"
            />
            <Button type="submit" size="sm" className="h-10 w-10 p-0" disabled={!input.trim() || busy} aria-label="Send"><Send className="h-4 w-4" /></Button>
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-600">AI answers can be wrong. Verify company-specific facts.</p>
        </form>
      </section>
    </div>
  );
}
