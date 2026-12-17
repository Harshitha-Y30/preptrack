import { useAuth } from '../context/AuthContext.jsx';
import { Icon } from './ui.jsx';
import { daysUntil } from '../utils/format';

const longDate = (iso) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
};

/** Slim bar at the top of every page: exam name, exam date and days left. */
export default function ExamBar({ onEdit }) {
  const { user } = useAuth();
  const exam = user.exam;
  if (!exam?.name) return null;

  const days = exam.date ? daysUntil(exam.date) : null;
  const tone = days === null ? 'none' : days < 0 ? 'past' : days <= 7 ? 'urgent' : days <= 30 ? 'soon' : 'calm';

  return (
    <section className={`exam-bar exam-${tone}`} aria-label="Exam countdown">
      <span className="exam-bar-icon"><Icon name="target" size={22} /></span>
      <div className="exam-bar-main">
        <strong>{exam.name}</strong>
        <span className="muted">{exam.date ? `Exam on ${longDate(exam.date)}` : 'No exam date set yet'}</span>
      </div>

      {days !== null && days >= 0 && (
        <div className="exam-count" aria-label={days === 0 ? 'Exam is today' : `${days} days left`}>
          <strong>{days === 0 ? 'Today' : days}</strong>
          <span>{days === 0 ? 'is the exam' : days === 1 ? 'day left' : 'days left'}</span>
        </div>
      )}
      {days !== null && days < 0 && <span className="muted">This date has passed</span>}

      <button className="btn btn-ghost btn-sm" onClick={onEdit}>{exam.date ? 'Change' : 'Add date'}</button>
    </section>
  );
}
