import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage, getFieldErrors } from '../api/client';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, ErrorNote, Field, Modal, Spinner, StatusBadge } from '../components/ui.jsx';
import { notifyChanged } from '../utils/notify';
import { MAX_STAGE, STATUS_LABELS, agoLabel, dueLabel, subjectColor } from '../utils/format';

const EMPTY = { subject: '', title: '', progress: 0, notes: '' };

export default function Topics() {
  const toast = useToast();
  const [topics, setTopics] = useState([]);
  const [filters, setFilters] = useState({ subject: '', status: '', q: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | topic

  const load = useCallback(async () => {
    setError('');
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const res = await api.get('/topics', { params });
      setTopics(res.data.data.topics);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Debounce so typing in the search box does not fire a request per keystroke.
  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
  }, [load]);

  const subjects = useMemo(() => [...new Set(topics.map((t) => t.subject))], [topics]);
  const [allSubjects, setAllSubjects] = useState([]);
  useEffect(() => {
    api.get('/topics/subjects').then((r) => setAllSubjects(r.data.data.subjects)).catch(() => {});
  }, [topics]); // topics also changes on a rename, when the count stays the same

  const grouped = useMemo(() => {
    const map = new Map();
    topics.forEach((t) => map.set(t.subject, [...(map.get(t.subject) || []), t]));
    return [...map.entries()];
  }, [topics]);

  const changeStatus = async (topic, status) => {
    try {
      const res = await api.patch(`/topics/${topic._id}`, { status });
      setTopics((list) => list.map((t) => (t._id === topic._id ? res.data.data.topic : t)));
      notifyChanged();
      if (status === 'completed') toast('Completed. First revision is scheduled for tomorrow');
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    }
  };

  const remove = async (topic) => {
    if (!window.confirm(`Delete "${topic.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/topics/${topic._id}`);
      setTopics((list) => list.filter((t) => t._id !== topic._id));
      toast('Topic deleted');
      notifyChanged();
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    }
  };

  const filtering = filters.subject || filters.status || filters.q;

  return (
    <div className="page">
      <header className="page-head row">
        <div>
          <h1>Topics</h1>
          <p>Everything on your syllabus, grouped by subject.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>Add topic</button>
      </header>

      <div className="filters">
        <input placeholder="Search topics" value={filters.q} onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))} aria-label="Search topics" />
        <select value={filters.subject} onChange={(e) => setFilters((f) => ({ ...f, subject: e.target.value }))} aria-label="Filter by subject">
          <option value="">All subjects</option>
          {allSubjects.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))} aria-label="Filter by status">
          <option value="">Any status</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      <ErrorNote message={error} onRetry={load} />
      {loading ? (
        <Spinner />
      ) : grouped.length === 0 ? (
        <EmptyState
          title={filtering ? 'No topics match' : 'No topics yet'}
          action={!filtering && <button className="btn btn-primary" onClick={() => setEditing('new')}>Add your first topic</button>}
        >
          {filtering ? 'Try a different search or clear the filters.' : 'Add a topic to start tracking your progress.'}
        </EmptyState>
      ) : (
        grouped.map(([subject, items]) => (
          <section className="panel" key={subject}>
            <div className="panel-head subject-head">
              <span className="subject-avatar" style={{ background: subjectColor(subject) }}>{subject.charAt(0).toUpperCase()}</span>
              <div className="subject-title">
                <h2>{subject}</h2>
                <span className="muted">{items.filter((t) => t.status === 'completed').length}/{items.length} completed</span>
              </div>
              <div className="track subject-track" aria-hidden="true">
                <div className="seg" style={{ width: `${(items.filter((t) => t.status === 'completed').length / items.length) * 100}%`, background: subjectColor(subject) }} />
              </div>
            </div>
            <ul className="rows">
              {items.map((t) => (
                <li key={t._id}>
                  <div className="row-main">
                    <strong>{t.title}</strong>
                    {t.notes && <span className="muted">{t.notes}</span>}
                    <div className="prog" role="img" aria-label={`${t.progress}% done`}>
                      <div className="track"><div className={`seg ${t.status === 'completed' ? 'seg-good' : 'seg-done'}`} style={{ width: `${t.progress}%` }} /></div>
                      <span>{t.progress}%</span>
                    </div>
                    {t.status === 'completed' && (
                      <span className="muted">
                        {t.isMastered ? 'Mastered after 4 revisions' : `Revision ${t.revisionStage + 1} of ${MAX_STAGE}: ${dueLabel(t.nextRevisionDate)}`}
                      </span>
                    )}
                    <span className="muted">Updated {agoLabel(t.updatedAt)}</span>
                  </div>
                  <StatusBadge status={t.status} />
                  <select className="status-select" value={t.status} onChange={(e) => changeStatus(t, e.target.value)} aria-label={`Status of ${t.title}`}>
                    {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(t)}>Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(t)}>Delete</button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {editing && (
        <TopicModal
          topic={editing === 'new' ? null : editing}
          subjects={allSubjects.length ? allSubjects : subjects}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            toast('Topic saved');
            notifyChanged();
            load();
          }}
        />
      )}
    </div>
  );
}

function TopicModal({ topic, subjects, onClose, onSaved }) {
  const [form, setForm] = useState(topic ? { subject: topic.subject, title: topic.title, progress: topic.progress, notes: topic.notes || '' } : EMPTY);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFieldErrors({});
    try {
      const payload = { ...form, progress: Number(form.progress) };
      if (topic) await api.patch(`/topics/${topic._id}`, payload);
      else await api.post('/topics', payload);
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={topic ? 'Edit topic' : 'Add topic'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <ErrorNote message={error && !Object.keys(fieldErrors).length ? error : ''} />
        <Field label="Subject" error={fieldErrors.subject}>
          <input list="subject-options" value={form.subject} onChange={set('subject')} placeholder="e.g. Operating Systems" autoFocus />
          <datalist id="subject-options">{subjects.map((s) => <option key={s} value={s} />)}</datalist>
        </Field>
        <Field label="Topic" error={fieldErrors.title}>
          <input value={form.title} onChange={set('title')} placeholder="e.g. Deadlocks" />
        </Field>
        <Field label={`Progress: ${form.progress}%`} error={fieldErrors.progress}>
          <input type="range" min="0" max="100" step="5" value={form.progress} onChange={set('progress')} />
        </Field>
        <p className="hint">0% is not started and 100% marks the topic completed and schedules its revisions.</p>
        <Field label="Notes (optional)" error={fieldErrors.notes}>
          <textarea rows="3" value={form.notes} onChange={set('notes')} maxLength={500} />
        </Field>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save topic'}</button>
        </div>
      </form>
    </Modal>
  );
}
