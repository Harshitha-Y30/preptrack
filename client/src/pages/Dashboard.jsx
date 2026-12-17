import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ExamModal from '../components/ExamModal.jsx';
import { EmptyState, ErrorNote, Icon, ProgressRing, Spinner } from '../components/ui.jsx';
import { notifyChanged } from '../utils/notify';
import { MAX_STAGE, dueLabel, endOfLocalDay, fmtShort, greeting, scoreTone, subjectColor } from '../utils/format';

export default function Dashboard() {
  const { user } = useAuth();
  const { chart } = useTheme();
  const toast = useToast();
  const [summary, setSummary] = useState(null);
  const [due, setDue] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revising, setRevising] = useState(null);
  const [examOpen, setExamOpen] = useState(false);
  const skipKey = `preptrack_skip_exam_${user._id}`;

  const load = useCallback(async () => {
    setError('');
    try {
      const [s, d] = await Promise.all([
        api.get('/analytics/summary'),
        api.get('/topics/due', { params: { before: endOfLocalDay().toISOString() } }),
      ]);
      setSummary(s.data.data);
      setDue(d.data.data.topics);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // First visit: ask which exam they are preparing for (once; "Skip" is remembered).
  useEffect(() => {
    if (!user.exam?.name && !localStorage.getItem(skipKey)) setExamOpen(true);
  }, [user.exam?.name, skipKey]);

  const closeExam = () => {
    if (!user.exam?.name) localStorage.setItem(skipKey, '1');
    setExamOpen(false);
  };

  const markRevised = async (topic) => {
    setRevising(topic._id);
    try {
      await api.post(`/topics/${topic._id}/revise`);
      toast(`Revised "${topic.title}"`);
      notifyChanged();
      await load();
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    } finally {
      setRevising(null);
    }
  };

  if (loading) return <Spinner />;
  if (error && !summary) return <ErrorNote message={error} onRetry={load} />;

  const { totals, subjectProgress, scoreTrend, weakAreas } = summary;
  const isNew = totals.topics === 0 && totals.tests === 0;
  const completionPercent = totals.topics ? Math.round((totals.completed / totals.topics) * 100) : 0;
  const weakest = weakAreas[0];
  const latest = scoreTrend[scoreTrend.length - 1];
  const previous = scoreTrend[scoreTrend.length - 2];
  const delta = latest && previous ? Math.round((latest.percent - previous.percent) * 10) / 10 : null;
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  const stats = [
    { label: 'Topics completed', value: `${totals.completed}/${totals.topics}`, icon: 'check', tone: 'good' },
    { label: 'In progress', value: totals.inProgress, icon: 'activity', tone: 'warn' },
    { label: 'Mock tests', value: totals.tests, icon: 'tests', tone: 'brand' },
    { label: 'Average score', value: totals.averageScore == null ? '–' : `${totals.averageScore}%`, icon: 'target', tone: 'violet' },
  ];

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <span className="hero-eyebrow">{today}</span>
          <h1>{greeting()}, {user.name.split(' ')[0]}</h1>
          <p>
            {due.length
              ? `You have ${due.length} topic${due.length === 1 ? '' : 's'} to revise today. A little revision now saves hours later.`
              : 'Nothing to revise today. Keep moving through your syllabus.'}
          </p>
          <div className="chips">
            {!user.exam?.name && (
              <button className="chip chip-btn chip-exam" onClick={() => setExamOpen(true)}>
                <Icon name="target" size={15} /> Set your exam
              </button>
            )}
            <span className="chip"><Icon name="repeat" size={15} /> {due.length} to revise</span>
            <span className="chip"><Icon name="tests" size={15} /> {totals.tests} mock test{totals.tests === 1 ? '' : 's'}</span>
            {weakest && <span className="chip chip-focus"><Icon name="activity" size={15} /> Focus: {weakest.subject} ({weakest.avgPercent}%)</span>}
          </div>
          <div className="hero-actions">
            <Link className="btn btn-light btn-sm" to="/topics"><Icon name="plus" size={15} /> Add topic</Link>
            <Link className="btn btn-outline-light btn-sm" to="/tests"><Icon name="plus" size={15} /> Log a test</Link>
          </div>
        </div>
        <div className="hero-ring">
          <ProgressRing percent={completionPercent} />
          <span>Syllabus completed</span>
        </div>
      </section>

      {isNew && (
        <EmptyState title="Start with your syllabus" action={<Link className="btn btn-primary" to="/topics">Add your first topic</Link>}>
          Add the topics you are studying, then log a mock test to unlock charts and weak-area insights.
        </EmptyState>
      )}

      {!isNew && (
        <>
          <section className="stats">
            {stats.map((s) => (
              <div className={`stat stat-${s.tone}`} key={s.label}>
                <span className="stat-icon"><Icon name={s.icon} size={20} /></span>
                <div>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </div>
              </div>
            ))}
          </section>

          <section className="panel due-panel">
            <div className="panel-head">
              <h2>Revise today</h2>
              <span className="muted">Intervals: 1, 3, 7 and 15 days after you complete a topic</span>
            </div>
            {due.length === 0 ? (
              <p className="muted pad">You are all caught up. Completed topics will appear here when they are due.</p>
            ) : (
              <ul className="due-list">
                {due.map((t) => (
                  <li key={t._id}>
                    <span className="dot" style={{ background: subjectColor(t.subject) }} />
                    <div className="due-main">
                      <strong>{t.title}</strong>
                      <span className="muted">
                        {t.subject} · revision {t.revisionStage + 1} of {MAX_STAGE} ·{' '}
                        <em className={dueLabel(t.nextRevisionDate).startsWith('Overdue') ? 'overdue' : ''}>{dueLabel(t.nextRevisionDate)}</em>
                      </span>
                    </div>
                    <button className="btn btn-primary btn-sm" disabled={revising === t._id} onClick={() => markRevised(t)}>
                      {revising === t._id ? 'Saving…' : 'Mark revised'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="grid-2">
            <section className="panel">
              <div className="panel-head"><h2>Subject progress</h2></div>
              {subjectProgress.length === 0 ? (
                <p className="muted pad">No topics yet.</p>
              ) : (
                <ul className="bars">
                  {subjectProgress.map((s) => {
                    const color = subjectColor(s.subject);
                    return (
                      <li key={s.subject}>
                        <div className="bar-row">
                          <span className="bar-name"><i className="dot" style={{ background: color }} />{s.subject}</span>
                          <span className="muted">{s.completed}/{s.total} · {s.percent}%</span>
                        </div>
                        <div className="track" role="img" aria-label={`${s.percent}% completed`}>
                          <div className="seg" style={{ width: `${(s.completed / s.total) * 100}%`, background: color }} />
                          <div className="seg" style={{ width: `${(s.inProgress / s.total) * 100}%`, background: color, opacity: 0.35 }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2>Weak areas</h2>
                <span className="legend"><i className="lg lg-bad" />&lt;50 <i className="lg lg-warn" />&lt;70 <i className="lg lg-good" />70+</span>
              </div>
              {weakAreas.length === 0 ? (
                <p className="muted pad">Log a mock test with subject marks to see where you lose points.</p>
              ) : (
                <ul className="bars">
                  {weakAreas.map((w) => (
                    <li key={w.subject}>
                      <div className="bar-row">
                        <span>{w.subject}</span>
                        <span className="muted">{w.avgPercent}% · {w.attempts} test{w.attempts === 1 ? '' : 's'}</span>
                      </div>
                      <div className="track">
                        <div className={`seg tone-bg-${scoreTone(w.avgPercent)}`} style={{ width: `${w.avgPercent}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="panel">
            <div className="panel-head">
              <h2>Score trend</h2>
              {latest ? (
                <span className="trend-note">
                  Latest <strong>{latest.percent}%</strong>
                  {delta !== null && <em className={delta >= 0 ? 'up' : 'down'}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)} pts</em>}
                </span>
              ) : (
                <span className="muted">No tests yet</span>
              )}
            </div>
            {scoreTrend.length < 2 ? (
              <p className="muted pad">Log at least two mock tests to see your trend.</p>
            ) : (
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={scoreTrend.map((t) => ({ ...t, label: fmtShort(t.date) }))} margin={{ top: 8, right: 16, bottom: 0, left: -12 }}>
                    <defs>
                      <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={chart.line} stopOpacity={0.35} />
                        <stop offset="100%" stopColor={chart.line} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={chart.grid} vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: chart.tick }} tickLine={false} axisLine={{ stroke: chart.grid }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: chart.tick }} tickLine={false} axisLine={false} />
                    <Tooltip
                      formatter={(v) => [`${v}%`, 'Score']}
                      labelFormatter={(_l, p) => p[0]?.payload.name}
                      contentStyle={{ background: chart.tip, color: chart.tipText, border: `1px solid ${chart.grid}`, borderRadius: 8 }}
                      labelStyle={{ color: chart.tipText, fontWeight: 600 }}
                    />
                    <Area type="monotone" dataKey="percent" stroke={chart.line} strokeWidth={2.5} fill="url(#trendFill)" dot={{ r: 4, fill: chart.line, strokeWidth: 0 }} activeDot={{ r: 6 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </>
      )}
      {examOpen && <ExamModal onClose={closeExam} onSaved={() => { setExamOpen(false); load(); }} />}
    </div>
  );
}
