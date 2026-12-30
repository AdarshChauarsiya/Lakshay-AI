import { useEffect } from 'react';
import { prefetchPage, prefetchAllWhenIdle } from '../../pages/index.js';
import { prefetch } from '../../lib/useApi';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { m, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard, FileText, Compass, ScanSearch, Briefcase, Building2, BookOpenCheck, Mic, KanbanSquare,
  Users, LineChart, MessageSquareText, Settings, LogOut, Menu, X, Flame,
} from 'lucide-react';
import { Logo } from '../ui';
import { useAuth } from '../../store/auth';
import { useUI } from '../../store/ui';
import { cn } from '../../lib/utils';

export const NAV = [
  { group: 'Overview', items: [{ to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    group: 'Intelligence',
    items: [
      { to: '/app/resume', label: 'Resume Analyzer', icon: FileText },
      { to: '/app/careers', label: 'Career Paths', icon: Compass },
      { to: '/app/ats', label: 'ATS Analyzer', icon: ScanSearch },
      { to: '/app/jobs', label: 'Job Explorer', icon: Briefcase },
      { to: '/app/companies', label: 'Company Explorer', icon: Building2 },
    ],
  },
  {
    group: 'Prepare',
    items: [
      { to: '/app/prep', label: 'Preparation Hub', icon: BookOpenCheck },
      { to: '/app/mock', label: 'Mock Interview', icon: Mic },
      { to: '/app/assistant', label: 'Career Assistant', icon: MessageSquareText },
    ],
  },
  {
    group: 'Track',
    items: [
      { to: '/app/tracker', label: 'Applications', icon: KanbanSquare },
      { to: '/app/community', label: 'Community', icon: Users },
      { to: '/app/analytics', label: 'Analytics', icon: LineChart },
    ],
  },
];

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-6">
        <Logo />
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">{g.group}</p>
            <div className="space-y-0.5">
              {g.items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  onMouseEnter={() => prefetchPage(to)}
                  onFocus={() => prefetchPage(to)}
                  className={({ isActive }) =>
                    cn('group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition', isActive ? 'bg-white/[0.07] text-white' : 'text-slate-400 hover:bg-white/[0.04] hover:text-white')
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <m.span layoutId="nav-active" className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand" />}
                      <Icon className={cn('h-4 w-4', isActive ? 'text-saffron' : 'text-slate-500 group-hover:text-slate-300')} />
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/[0.06] p-3">
        <NavLink to="/app/settings" onClick={onNavigate} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[0.04]">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{user?.name?.[0]?.toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.headline || user?.email}</p>
          </div>
          <Settings className="h-4 w-4 text-slate-500" />
        </NavLink>
        <button
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-500 transition hover:bg-white/[0.04] hover:text-rose-300"
        >
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const { sidebarOpen, setSidebar } = useUI();
  const { user } = useAuth();
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    prefetch('/dashboard');
    prefetchAllWhenIdle();
  }, []);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/[0.06] bg-ink-900/60 backdrop-blur-xl lg:block">
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <>
            <m.div className="fixed inset-0 z-40 bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebar(false)} />
            <m.aside className="fixed inset-y-0 left-0 z-50 w-72 border-r border-white/10 bg-ink-900 lg:hidden" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
              <button className="absolute right-3 top-5 rounded-lg p-2 text-slate-400 hover:bg-white/10" onClick={() => setSidebar(false)} aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
              <SidebarContent onNavigate={() => setSidebar(false)} />
            </m.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/[0.06] bg-ink-950/70 px-4 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden" onClick={() => setSidebar(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <Logo size="sm" />
            </div>
            <p className="hidden text-sm text-slate-400 lg:block">
              Namaste, <span className="font-medium text-white">{user?.name?.split(' ')[0]}</span> 👋 — every day closer to your लक्ष्य.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-saffron/20 bg-saffron/10 px-3 py-1.5 text-xs font-medium text-orange-200" title="Daily preparation streak">
            <Flame className="h-3.5 w-3.5 text-saffron" />
            {user?.streak?.current || 0} day streak
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">
          {/* CSS enter animation only — no exit phase, so navigation is never delayed. */}
          <div key={location.pathname} className="animate-page">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
