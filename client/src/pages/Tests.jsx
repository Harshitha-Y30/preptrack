import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage, getFieldErrors } from '../api/client';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, ErrorNote, Field, Modal, Spinner } from '../components/ui.jsx';
import { notifyChanged } from '../utils/notify';
import { fmtDate, scoreTone, todayInputValue } from '../utils/format';

const newRow = () => ({ subject: '', marks: '', max: '' });

export default function Tests() {
  const toast = useToast();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/tests');
      setTests(res.data.data.tests);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (test) => {
    if (!window.confirm(`Delete "${test.name}"?`)) return;
    try {
      await api.delete(`/tests/${test._id}`);
      setTests((l) => l.filter((t) => t._id !== test._id));
      toast('Test deleted');
      notifyChanged();
    } catch (err) {
      toast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="page">
      <header className="page-head row">
        <div>
          <h1>Mock tests</h1>
          <p>Record subject-wise marks to find your weak areas.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>Log a test</button>
      </header>

      <ErrorNote message={error} onRetry={load} />
      {loading ? (
        <Spinner />
      ) : tests.length === 0 ? (
        <EmptyState title="No mock tests yet" action={<button className="btn btn-primary" onClick={() => setAdding(true)}>Log your first test</button>}>
          Enter the marks you scored in each subject. The dashboard turns them into a trend and a weak-area list.
        </EmptyState>
      ) : (
        <section className="panel">
          <ul className="rows">
            {tests.map((t) => (
              <li key={t._id} className="test-row">
                <div className="row-main">
                  <strong>{t.name}</strong>
                  <span className="muted">{fmtDate(t.date)} · {t.subjectScores.length} subject{t.subjectScores.length === 1 ? '' : 's'}</span>
                </div>
                <div className="score">
                  <strong className={`tone-${scoreTone(t.percent)}`}>{t.percent}%</strong>
                  <span className="muted">{t.totalScore}/{t.maxScore}</span>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setOpen(open === t._id ? null : t._id)} aria-expanded={open === t._id}>
                  {open === t._id ? 'Hide' : 'Breakdown'}
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => remove(t)}>Delete</button>
                {open === t._id && (
                  <table className="breakdown">
                    <thead><tr><th>Subject</th><th>Marks</th><th>Percent</th></tr></thead>
                    <tbody>
                      {t.subjectScores.map((s) => (
                        <tr key={s.subject}>
                          <td>{s.subject}</td>
                          <td>{s.marks}/{s.max}</td>
                          <td>{Math.round((s.marks / s.max) * 1000) / 10}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {adding && <TestModal onClose={() => setAdding(false)} onSaved={() => { setAdding(false); toast('Test saved'); notifyChanged(); load(); }} />}
    </div>
  );
}

function TestModal({ onClose, onSaved }) {
  const [name, setName] = useState('');
  const [date, setDate] = useState(todayInputValue());
  const [rows, setRows] = useState([newRow(), newRow()]);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const setRow = (i, key) => (e) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, [key]: e.target.value } : row)));

  const total = rows.reduce((s, r) => s + (Number(r.marks) || 0), 0);
  const max = rows.reduce((s, r) => s + (Number(r.max) || 0), 0);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    // Blank rows are ignored so people can leave unused rows empty.
    const subjectScores = rows.filter((r) => r.subject.trim() || r.marks !== '' || r.max !== '');
    setBusy(true);
    try {
      await api.post('/tests', { name, date, subjectScores });
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Log a mock test" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <ErrorNote message={error} />
        <div className="two-col">
          <Field label="Test name" error={fieldErrors.name}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mock Test 6" autoFocus />
          </Field>
          <Field label="Date" error={fieldErrors.date}>
            <input type="date" value={date} max={todayInputValue()} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>

        <div className="score-rows">
          <div className="score-head"><span>Subject</span><span>Marks</span><span>Out of</span><span /></div>
          {rows.map((r, i) => (
            <div className="score-row" key={i}>
              <input aria-label={`Subject ${i + 1}`} value={r.subject} onChange={setRow(i, 'subject')} placeholder="Subject" />
              <input aria-label={`Marks ${i + 1}`} type="number" min="0" step="any" value={r.marks} onChange={setRow(i, 'marks')} />
              <input aria-label={`Maximum ${i + 1}`} type="number" min="1" step="any" value={r.max} onChange={setRow(i, 'max')} />
              <button type="button" className="icon-btn" aria-label={`Remove row ${i + 1}`} onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((_, x) => x !== i) : rs))}>×</button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRows((r) => [...r, newRow()])} disabled={rows.length >= 12}>Add subject</button>
        </div>

        <p className="total">Total: <strong>{total}/{max}</strong>{max > 0 && <> ({Math.round((total / max) * 1000) / 10}%)</>}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save test'}</button>
        </div>
      </form>
    </Modal>
  );
}
