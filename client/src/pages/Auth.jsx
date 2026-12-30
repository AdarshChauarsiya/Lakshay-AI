import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { m } from 'motion/react';
import toast from 'react-hot-toast';
import { Mail, Lock, User, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Logo, Button, Field } from '../components/ui';
import { useAuth } from '../store/auth';
import { errMsg } from '../lib/api';

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      toast.success(isLogin ? 'Welcome back!' : 'Account created — let’s find your लक्ष्य');
      navigate(isLogin ? location.state?.from || '/app' : '/app/resume', { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-white/[0.06] lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 grid-bg" />
        <div className="pointer-events-none absolute -left-20 top-1/3 h-96 w-96 rounded-full bg-saffron/25 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-violet/25 blur-[120px]" />
        <Link to="/" className="relative"><Logo size="lg" /></Link>
        <div className="relative">
          <h2 className="text-5xl font-bold leading-tight">
            Interview prep that
            <br />
            <span className="text-gradient">knows you.</span>
          </h2>
          <p className="mt-4 max-w-md text-slate-400">Upload your resume once. लक्ष्यAI maps your skills to roles, finds your gaps, and coaches you until you’re ready.</p>
        </div>
        <div className="glass relative max-w-md space-y-3 p-5">
          {['Resume score + role compatibility in 30 seconds', 'ATS gap analysis against any job description', 'AI mock interviews with per-answer feedback'].map((t) => (
            <p key={t} className="flex items-center gap-2 text-sm text-slate-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-mint" /> {t}
            </p>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
          <Link to="/" className="mb-10 inline-block lg:hidden"><Logo /></Link>
          <h1 className="text-3xl font-bold">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
          <p className="mt-2 text-sm text-slate-400">{isLogin ? 'Continue your preparation journey.' : 'Free forever for individual candidates.'}</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {!isLogin && (
              <Field label="Full name">
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input className="field pl-10" placeholder="Aarav Sharma" value={form.name} onChange={set('name')} required minLength={2} autoComplete="name" />
                </div>
              </Field>
            )}
            <Field label="Email">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input className="field pl-10" type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} required autoComplete="email" />
              </div>
            </Field>
            <Field label="Password" hint={!isLogin ? 'At least 8 characters' : undefined}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input className="field pl-10" type="password" placeholder="••••••••" value={form.password} onChange={set('password')} required minLength={isLogin ? 1 : 8} autoComplete={isLogin ? 'current-password' : 'new-password'} />
              </div>
            </Field>
            <Button type="submit" className="w-full" size="lg" loading={loading} icon={ArrowRight}>
              {isLogin ? 'Log in' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            {isLogin ? 'New to लक्ष्यAI? ' : 'Already have an account? '}
            <Link to={isLogin ? '/register' : '/login'} className="font-medium text-saffron hover:underline">
              {isLogin ? 'Create an account' : 'Log in'}
            </Link>
          </p>
        </m.div>
      </div>
    </div>
  );
}
