import { clsx } from 'clsx';

export const cn = (...args) => clsx(...args);

export const scoreTone = (s) => (s >= 75 ? 'good' : s >= 55 ? 'warn' : 'bad');
export const toneText = { good: 'text-emerald-400', warn: 'text-amber-400', bad: 'text-rose-400' };
export const toneLabel = { good: 'Strong', warn: 'Fair', bad: 'Needs work' };
export const toneStroke = { good: '#34d399', warn: '#fbbf24', bad: '#fb7185' };

export const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => (d ? new Date(d).toLocaleDateString('en-IN', opts) : '—');
export const timeAgo = (d) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'just now';
  const units = [[31536000, 'y'], [2592000, 'mo'], [86400, 'd'], [3600, 'h'], [60, 'm']];
  for (const [secs, u] of units) if (s >= secs) return `${Math.floor(s / secs)}${u} ago`;
  return 'just now';
};
export const daysUntil = (d) => (d ? Math.ceil((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000) : null);
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
