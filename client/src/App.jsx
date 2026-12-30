import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './store/auth';
import AppLayout from './components/layout/AppLayout';
import { PageLoader, Logo } from './components/ui';
import { pageLoaders } from './pages/index.js';

const page = (path) => lazy(pageLoaders[path]);
const Landing = page('/');
const Auth = page('/auth');
const Dashboard = page('/app');
const ResumeAnalyzer = page('/app/resume');
const Careers = page('/app/careers');
const AtsAnalyzer = page('/app/ats');
const JobExplorer = page('/app/jobs');
const CompanyExplorer = page('/app/companies');
const PrepHub = page('/app/prep');
const MockInterview = page('/app/mock');
const Assistant = page('/app/assistant');
const Tracker = page('/app/tracker');
const Community = page('/app/community');
const Analytics = page('/app/analytics');
const Settings = page('/app/settings');

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="animate-pulse">
        <Logo size="lg" />
      </div>
    </div>
  );
}

function Protected({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

function GuestOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/app" replace /> : children;
}

export default function App() {
  const { ready, bootstrap } = useAuth();
  useEffect(() => {
    bootstrap();
  }, [bootstrap]);
  if (!ready) return <Splash />;

  return (
    <Suspense fallback={<Splash />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<GuestOnly><Auth mode="login" /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><Auth mode="register" /></GuestOnly>} />
        <Route path="/app" element={<Protected><AppLayout /></Protected>}>
          {[
            ['', Dashboard], ['resume', ResumeAnalyzer], ['careers', Careers], ['ats', AtsAnalyzer], ['jobs', JobExplorer],
            ['companies', CompanyExplorer], ['companies/:name', CompanyExplorer], ['prep', PrepHub], ['prep/:id', PrepHub],
            ['mock', MockInterview], ['mock/:id', MockInterview], ['assistant', Assistant], ['tracker', Tracker],
            ['community', Community], ['analytics', Analytics], ['settings', Settings],
          ].map(([path, Page]) => (
            <Route key={path || 'index'} index={!path} path={path || undefined} element={<Suspense fallback={<PageLoader />}><Page /></Suspense>} />
          ))}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
