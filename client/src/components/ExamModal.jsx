import { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorNote, Field, Modal } from './ui.jsx';
import { notifyChanged } from '../utils/notify';
import { isoDay, todayInputValue } from '../utils/format';

const CUSTOM = 'custom';

/**
 * Step 1: choose the exam (GATE, JEE Main, ...).
 * Step 2: only for exams with branches (GATE), choose the branch.
 * Then an optional date and an optional starter syllabus.
 */
export default function ExamModal({ onClose, onSaved }) {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [templates, setTemplates] = useState([]);
  const [group, setGroup] = useState(''); // exam group name, CUSTOM, or ''
  const [branchId, setBranchId] = useState('');
  const [customName, setCustomName] = useState('');
  const [date, setDate] = useState(isoDay(user.exam?.date));
  const [addSyllabus, setAddSyllabus] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get('/templates')
      .then((res) => {
        const list = res.data.data.templates;
        setTemplates(list);
        const current = user.exam?.name;
        if (!current) return;
        const match = list.find((t) => t.name === current);
        if (match) {
          setGroup(match.group);
          setBranchId(match.id);
        } else {
          setGroup(CUSTOM);
          setCustomName(current);
        }
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [user.exam?.name]);

  const groups = useMemo(() => {
    const map = new Map();
    templates.forEach((t) => map.set(t.group, [...(map.get(t.group) || []), t]));
    return [...map.entries()].map(([name, items]) => ({ name, items }));
  }, [templates]);

  const activeGroup = groups.find((g) => g.name === group);
  const hasBranches = activeGroup && activeGroup.items.length > 1;
  const selected = activeGroup ? (hasBranches ? activeGroup.items.find((t) => t.id === branchId) : activeGroup.items[0]) : null;
  const examName = group === CUSTOM ? customName.trim() : selected?.name || '';

  const pickGroup = (g) => {
    setError('');
    setGroup(g.name);
    // Keep the branch only if it belongs to this exam.
    setBranchId(g.items.length === 1 ? g.items[0].id : g.items.some((t) => t.id === branchId) ? branchId : '');
  };

  const save = async (e) => {
    e.preventDefault();
    if (!group) return setError('Choose your exam first');
    if (group === CUSTOM && !examName) return setError('Enter the name of your exam');
    if (hasBranches && !selected) return setError(`Choose your ${group} branch`);

    setBusy(true);
    setError('');
    try {
      const res = await api.patch('/auth/profile', {
        examName,
        // Noon UTC keeps the same calendar day in every timezone.
        examDate: date ? `${date}T12:00:00.000Z` : null,
      });
      updateUser(res.data.data.user);
      if (selected && addSyllabus) {
        const applied = await api.post(`/templates/${selected.id}/apply`);
        const { created, skipped } = applied.data.data;
        toast(created ? `Added ${created} starter topics${skipped ? `, skipped ${skipped} you already had` : ''}` : 'All starter topics were already in your list');
      } else {
        toast('Exam saved');
      }
      notifyChanged();
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const clearExam = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await api.patch('/auth/profile', { examName: null, examDate: null });
      updateUser(res.data.data.user);
      toast('Exam removed');
      notifyChanged();
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Which exam are you preparing for?" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <ErrorNote message={error} />

        <h3 className="exam-group-title">1. Choose your exam</h3>
        <div className="exam-grid" role="radiogroup" aria-label="Exam">
          {groups.map((g) => (
            <label key={g.name} className={`exam-card ${group === g.name ? 'selected' : ''}`}>
              <input type="radio" name="exam" checked={group === g.name} onChange={() => pickGroup(g)} />
              <strong>{g.name}</strong>
              <span>{g.items.length > 1 ? `${g.items.length} branches` : `${g.items[0].topicCount} topics · ${g.items[0].subjectCount} subjects`}</span>
            </label>
          ))}
          <label className={`exam-card ${group === CUSTOM ? 'selected' : ''}`}>
            <input type="radio" name="exam" checked={group === CUSTOM} onChange={() => { setGroup(CUSTOM); setError(''); }} />
            <strong>Other exam</strong>
            <span>I will add my own topics</span>
          </label>
        </div>

        {hasBranches && (
          <div className="branch-step">
            <h3 className="exam-group-title">2. Choose your {group} branch</h3>
            <div className="exam-grid" role="radiogroup" aria-label={`${group} branch`}>
              {activeGroup.items.map((t) => (
                <label key={t.id} className={`exam-card ${branchId === t.id ? 'selected' : ''}`}>
                  <input type="radio" name="branch" checked={branchId === t.id} onChange={() => { setBranchId(t.id); setError(''); }} />
                  <strong>{t.branch}</strong>
                  <span>{t.fullName} · {t.topicCount} topics</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {group === CUSTOM && (
          <Field label="Exam name">
            <input value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="e.g. Semester 5 exams" maxLength={60} autoFocus />
          </Field>
        )}

        <Field label="Exam date (optional)">
          <input type="date" value={date} min={todayInputValue()} onChange={(e) => setDate(e.target.value)} />
        </Field>

        {selected && (
          <label className="check">
            <input type="checkbox" checked={addSyllabus} onChange={(e) => setAddSyllabus(e.target.checked)} />
            <span>
              Add the {selected.name} starter syllabus ({selected.topicCount} topics). You can edit or delete any of them later, and topics you already have are skipped.
            </span>
          </label>
        )}

        <div className="modal-actions spread">
          {user.exam?.name ? (
            <button type="button" className="btn btn-danger btn-sm" onClick={clearExam} disabled={busy}>Remove exam</button>
          ) : (
            <span />
          )}
          <div className="actions-right">
            <button type="button" className="btn btn-ghost" onClick={onClose}>{user.exam?.name ? 'Cancel' : 'Skip for now'}</button>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
