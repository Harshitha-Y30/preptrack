const { buildNotifications, isoWeekKey } = require('../utils/notifications');

const today = '2026-12-17';
const todayStart = new Date('2026-12-17T00:00:00.000Z');
const base = { today, todayStart, totals: { topics: 0, completed: 0 }, weakAreas: [], testCount: 0 };
const topic = (title, date) => ({ title, subject: 'OS', nextRevisionDate: new Date(date) });
const ids = (list) => list.map((n) => n.id);
const find = (list, prefix) => list.find((n) => n.id.startsWith(prefix));

describe('buildNotifications (pure logic)', () => {
  test('nothing to say for an empty account', () => {
    expect(buildNotifications(base)).toEqual([]);
  });

  test('revision: counts topics, names up to three, flags overdue as a warning', () => {
    const due = [topic('A', '2026-12-17T09:00:00Z'), topic('B', '2026-12-17T10:00:00Z'), topic('C', '2026-12-17T11:00:00Z'), topic('D', '2026-12-17T12:00:00Z')];
    const n = find(buildNotifications({ ...base, dueTopics: due }), 'revision');
    expect(n).toMatchObject({ id: 'revision-2026-12-17', severity: 'info', title: '4 topics to revise today', link: '/' });
    expect(n.message).toBe('A, B, C and 1 more.');

    const overdue = find(buildNotifications({ ...base, dueTopics: [topic('Old', '2026-12-15T09:00:00Z')] }), 'revision');
    expect(overdue.severity).toBe('warning');
    expect(overdue.title).toBe('1 topic to revise today');
    expect(overdue.message).toContain('1 overdue');
  });

  test.each([
    [0, 'exam-0', 'urgent', 'GATE CSE is today'],
    [1, 'exam-1', 'urgent', 'GATE CSE is tomorrow'],
    [3, 'exam-3', 'urgent', '3 days until GATE CSE'],
    [5, 'exam-7', 'warning', '5 days until GATE CSE'],
    [10, 'exam-14', 'info', '10 days until GATE CSE'],
    [30, 'exam-30', 'info', '30 days until GATE CSE'],
  ])('exam in %i days -> %s (%s)', (days, id, severity, title) => {
    const date = new Date(Date.UTC(2026, 11, 17 + days, 12)).toISOString();
    const n = find(buildNotifications({ ...base, exam: { name: 'GATE CSE', date } }), 'exam');
    expect(n).toMatchObject({ id, severity, title });
  });

  test('exam date may be a Date object, as Mongoose returns it', () => {
    const date = new Date(Date.UTC(2026, 11, 20, 12));
    expect(find(buildNotifications({ ...base, exam: { name: 'X', date } }), 'exam').title).toBe('3 days until X');
  });

  test('exam: silent when more than 30 days away or already past', () => {
    const far = new Date(Date.UTC(2027, 1, 20, 12)).toISOString();
    const past = new Date(Date.UTC(2026, 11, 10, 12)).toISOString();
    expect(find(buildNotifications({ ...base, exam: { name: 'X', date: far } }), 'exam')).toBeUndefined();
    expect(find(buildNotifications({ ...base, exam: { name: 'X', date: past } }), 'exam')).toBeUndefined();
  });

  test('exam message reports syllabus progress', () => {
    const date = new Date(Date.UTC(2026, 11, 24, 12)).toISOString();
    const n = find(buildNotifications({ ...base, exam: { name: 'X', date }, totals: { topics: 20, completed: 5 } }), 'exam');
    expect(n.message).toBe('25% of your syllabus is complete, with 15 topics left.');
  });

  test('weak areas: only subjects under 50%, at most two, once per week', () => {
    const weakAreas = [
      { subject: 'Operating Systems', avgPercent: 32, attempts: 2 },
      { subject: 'Networks', avgPercent: 45, attempts: 1 },
      { subject: 'Maths', avgPercent: 48, attempts: 3 },
      { subject: 'DSA', avgPercent: 80, attempts: 3 },
    ];
    const list = buildNotifications({ ...base, weakAreas }).filter((n) => n.type === 'weak');
    expect(list).toHaveLength(2);
    expect(list[0].id).toBe(`weak-operating-systems-${isoWeekKey(today)}`);
    expect(list[0].message).toContain('32%');
    expect(isoWeekKey('2026-12-17')).toBe('2026-W51');
    expect(isoWeekKey('2026-12-24')).not.toBe(isoWeekKey('2026-12-17'));
  });

  test('mock tests: first-test nudge, then a nudge after 14 quiet days', () => {
    const withTopics = { ...base, totals: { topics: 3, completed: 0 } };
    expect(ids(buildNotifications(withTopics))).toContain('test-first');
    expect(ids(buildNotifications({ ...withTopics, testCount: 2, lastTestDate: new Date('2026-12-10') }))).not.toContain('test-first');
    const old = find(buildNotifications({ ...withTopics, testCount: 2, lastTestDate: new Date('2026-12-01T10:00:00Z') }), 'test-gap');
    expect(old).toMatchObject({ id: 'test-gap-2026-12-01', message: 'Your last mock test was 16 days ago.' });
    expect(find(buildNotifications({ ...withTopics, testCount: 2, lastTestDate: new Date('2026-12-10T10:00:00Z') }), 'test-gap')).toBeUndefined();
  });

  test('milestones: highest one reached, and only with at least 5 topics', () => {
    expect(find(buildNotifications({ ...base, totals: { topics: 4, completed: 4 } }), 'milestone')).toBeUndefined();
    expect(find(buildNotifications({ ...base, totals: { topics: 10, completed: 6 } }), 'milestone').id).toBe('milestone-50');
    expect(find(buildNotifications({ ...base, totals: { topics: 10, completed: 10 } }), 'milestone').id).toBe('milestone-100');
    expect(find(buildNotifications({ ...base, totals: { topics: 10, completed: 2 } }), 'milestone')).toBeUndefined();
  });

  test('sorted most urgent first, ids unique', () => {
    const date = new Date(Date.UTC(2026, 11, 19, 12)).toISOString();
    const list = buildNotifications({
      ...base,
      exam: { name: 'X', date },
      dueTopics: [topic('A', '2026-12-17T09:00:00Z')],
      totals: { topics: 10, completed: 10 },
      weakAreas: [{ subject: 'OS', avgPercent: 30, attempts: 1 }],
      testCount: 1,
      lastTestDate: new Date('2026-12-16'),
    });
    expect(list.map((n) => n.severity)).toEqual(['urgent', 'warning', 'info', 'success']);
    expect(new Set(ids(list)).size).toBe(list.length);
  });
});
