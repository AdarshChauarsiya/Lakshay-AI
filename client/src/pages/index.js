// Single source of truth for code-split pages, so routes and prefetching share the same chunks.
export const pageLoaders = {
  '/': () => import('./Landing'),
  '/auth': () => import('./Auth'),
  '/app': () => import('./Dashboard'),
  '/app/resume': () => import('./ResumeAnalyzer'),
  '/app/careers': () => import('./Careers'),
  '/app/ats': () => import('./AtsAnalyzer'),
  '/app/jobs': () => import('./JobExplorer'),
  '/app/companies': () => import('./CompanyExplorer'),
  '/app/prep': () => import('./PrepHub'),
  '/app/mock': () => import('./MockInterview'),
  '/app/assistant': () => import('./Assistant'),
  '/app/tracker': () => import('./Tracker'),
  '/app/community': () => import('./Community'),
  '/app/analytics': () => import('./Analytics'),
  '/app/settings': () => import('./Settings'),
};

const started = new Set();
export function prefetchPage(path) {
  const load = pageLoaders[path];
  if (load && !started.has(path)) {
    started.add(path);
    load().catch(() => started.delete(path));
  }
}

/** Warm every app page in the background once the browser is idle (after first render). */
export function prefetchAllWhenIdle() {
  const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
  const paths = Object.keys(pageLoaders).filter((p) => p.startsWith('/app/'));
  const next = () => {
    const p = paths.shift();
    if (!p) return;
    prefetchPage(p);
    idle(next, { timeout: 4000 });
  };
  idle(next, { timeout: 4000 });
}
