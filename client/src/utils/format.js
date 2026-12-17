export const STATUS_LABELS = { not_started: 'Not started', in_progress: 'In progress', completed: 'Completed' };
export const MAX_STAGE = 4;

export const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtShort = (d) => new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export const endOfLocalDay = () => {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
};

const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/** "Overdue by 2 days", "Due today", "In 3 days". */
export function dueLabel(date) {
  const days = Math.round((startOfDay(date) - startOfDay(new Date())) / 86400000);
  if (days < 0) return `Overdue by ${-days} day${days === -1 ? '' : 's'}`;
  if (days === 0) return 'Due today';
  return `In ${days} day${days === 1 ? '' : 's'}`;
}

export const todayInputValue = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

/** "today", "yesterday", "3 days ago", or a date for older changes. */
export function agoLabel(date) {
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return `on ${fmtDate(date)}`;
}

/** Same subject name always gets the same accent colour. */
const SUBJECT_COLORS = ['#2F5BEA', '#12A07C', '#D98A00', '#7A4FE0', '#D6457A', '#0E9AB5'];
export function subjectColor(subject = '') {
  let hash = 0;
  for (const ch of subject.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return SUBJECT_COLORS[hash % SUBJECT_COLORS.length];
}

/** Colour band for a score: red under 50, amber under 70, green from 70. */
export const scoreTone = (percent) => (percent < 50 ? 'bad' : percent < 70 ? 'warn' : 'good');

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Whole days from today until a date stored as an ISO string (negative if it has passed). */
export function daysUntil(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return Math.round((new Date(y, m - 1, d) - startOfDay(new Date())) / 86400000);
}

/** "87 days left", "Tomorrow", "Today", "Exam date passed". */
export function countdownLabel(iso) {
  const days = daysUntil(iso);
  if (days < 0) return 'Exam date passed';
  if (days === 0) return 'Exam is today';
  if (days === 1) return '1 day left';
  return `${days} days left`;
}

export const isoDay = (iso) => (iso ? iso.slice(0, 10) : '');
