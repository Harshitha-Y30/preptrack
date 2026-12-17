/**
 * Builds the list of notifications for one student (pure function, no database access).
 * Nothing is stored: the list is recalculated from the current data, and every
 * notification has a stable id so the client can remember which ones were read.
 */
const SEVERITY_ORDER = { urgent: 0, warning: 1, info: 2, success: 3 };
const MILESTONES = [100, 75, 50, 25];
const TEST_GAP_DAYS = 14;

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const isoDay = (value) => new Date(value).toISOString().slice(0, 10);

/** Days since 1970 for a "YYYY-MM-DD" string or a Date, so date maths ignores timezones. */
const dayNumber = (day) => {
  const text = typeof day === 'string' ? day : new Date(day).toISOString();
  const [y, m, d] = text.slice(0, 10).split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

/** ISO week key such as "2026-W51", used so a weak-area reminder returns at most once a week. */
function isoWeekKey(day) {
  const date = new Date(dayNumber(day) * 86400000);
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${week}`;
}

const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function examBucket(days) {
  if (days <= 1) return days; // 0 = today, 1 = tomorrow
  if (days <= 3) return 3;
  if (days <= 7) return 7;
  if (days <= 14) return 14;
  return 30;
}

/**
 * @param {object} data
 * @param {string} data.today            "YYYY-MM-DD" in the student's timezone
 * @param {Date}   data.todayStart       start of the student's day (to tell "overdue" from "due today")
 * @param {Array}  data.dueTopics        completed topics whose revision date has arrived
 * @param {object} [data.exam]           { name, date }
 * @param {object} data.totals           { topics, completed }
 * @param {Array}  data.weakAreas        [{ subject, avgPercent, attempts }] lowest first
 * @param {Date}   [data.lastTestDate]
 * @param {number} data.testCount
 */
function buildNotifications({ today, todayStart, dueTopics = [], exam, totals = { topics: 0, completed: 0 }, weakAreas = [], lastTestDate, testCount = 0 }) {
  const list = [];

  // 1. Revision due or overdue
  if (dueTopics.length) {
    const overdue = dueTopics.filter((t) => new Date(t.nextRevisionDate) < todayStart).length;
    const names = dueTopics.slice(0, 3).map((t) => t.title).join(', ');
    const more = dueTopics.length > 3 ? ` and ${dueTopics.length - 3} more` : '';
    list.push({
      id: `revision-${today}`,
      type: 'revision',
      severity: overdue ? 'warning' : 'info',
      title: `${plural(dueTopics.length, 'topic')} to revise today`,
      message: `${names}${more}.${overdue ? ` ${overdue} overdue.` : ''}`,
      link: '/',
    });
  }

  // 2. Exam countdown (last 30 days)
  if (exam?.date) {
    const days = dayNumber(exam.date) - dayNumber(today);
    if (days >= 0 && days <= 30) {
      const name = exam.name || 'your exam';
      const remaining = totals.topics - totals.completed;
      const percent = totals.topics ? Math.round((totals.completed / totals.topics) * 100) : 0;
      list.push({
        id: `exam-${examBucket(days)}`,
        type: 'exam',
        severity: days <= 3 ? 'urgent' : days <= 7 ? 'warning' : 'info',
        title: days === 0 ? `${name} is today` : days === 1 ? `${name} is tomorrow` : `${days} days until ${name}`,
        message:
          days === 0
            ? 'Good luck! You have prepared for this.'
            : totals.topics
              ? `${percent}% of your syllabus is complete, with ${plural(remaining, 'topic')} left.`
              : 'Add your topics to plan the final days.',
        link: '/topics',
      });
    }
  }

  // 3. Weak subjects (below 50%), at most two, once a week each
  weakAreas
    .filter((w) => w.avgPercent < 50)
    .slice(0, 2)
    .forEach((w) =>
      list.push({
        id: `weak-${slug(w.subject)}-${isoWeekKey(today)}`,
        type: 'weak',
        severity: 'warning',
        title: `Focus on ${w.subject}`,
        message: `You average ${w.avgPercent}% in ${w.subject} across ${plural(w.attempts, 'test')}. Give it extra revision time.`,
        link: '/topics',
      })
    );

  // 4. Mock test reminders
  if (testCount === 0 && totals.topics > 0) {
    list.push({ id: 'test-first', type: 'test', severity: 'info', title: 'Log your first mock test', message: 'Enter your marks to find your weak subjects.', link: '/tests' });
  } else if (lastTestDate) {
    const gap = dayNumber(today) - dayNumber(isoDay(lastTestDate));
    if (gap >= TEST_GAP_DAYS) {
      list.push({ id: `test-gap-${isoDay(lastTestDate)}`, type: 'test', severity: 'info', title: 'Time for a mock test', message: `Your last mock test was ${gap} days ago.`, link: '/tests' });
    }
  }

  // 5. Syllabus milestone (only once there are enough topics for it to mean something)
  if (totals.topics >= 5) {
    const percent = Math.floor((totals.completed / totals.topics) * 100);
    const reached = MILESTONES.find((m) => percent >= m);
    if (reached) {
      list.push({
        id: `milestone-${reached}`,
        type: 'milestone',
        severity: 'success',
        title: `${reached}% of your syllabus completed`,
        message: reached === 100 ? 'Everything on your list is done. Keep revising!' : 'Nice progress. Keep the momentum going.',
        link: '/topics',
      });
    }
  }

  // Most urgent first; the sort is stable, so order inside a group is kept.
  return list.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

module.exports = { buildNotifications, isoWeekKey, dayNumber, SEVERITY_ORDER };
