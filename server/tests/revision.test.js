const { INTERVALS_IN_DAYS, nextRevisionDate, statusForProgress, applyStatus, applyProgress, advanceRevision } = require('../utils/revision');

const base = new Date('2026-01-01T10:00:00Z');
const daysBetween = (a, b) => Math.round((b - a) / 86400000);
const blankTopic = () => ({ status: 'not_started', completedAt: null, revisionStage: 0, nextRevisionDate: null });

describe('revision scheduler (pure logic)', () => {
  test('intervals are 1, 3, 7 and 15 days', () => {
    expect(INTERVALS_IN_DAYS).toEqual([1, 3, 7, 15]);
  });

  test('nextRevisionDate follows the intervals and ends with null', () => {
    expect(daysBetween(base, nextRevisionDate(0, base))).toBe(1);
    expect(daysBetween(base, nextRevisionDate(1, base))).toBe(3);
    expect(daysBetween(base, nextRevisionDate(2, base))).toBe(7);
    expect(daysBetween(base, nextRevisionDate(3, base))).toBe(15);
    expect(nextRevisionDate(4, base)).toBeNull();
  });

  test('completing a topic schedules the first revision for tomorrow', () => {
    const t = applyStatus(blankTopic(), 'completed', base);
    expect(t.completedAt).toEqual(base);
    expect(t.revisionStage).toBe(0);
    expect(daysBetween(base, t.nextRevisionDate)).toBe(1);
  });

  test('moving a completed topic back clears all revision data', () => {
    const t = applyStatus(applyStatus(blankTopic(), 'completed', base), 'in_progress');
    expect(t).toMatchObject({ status: 'in_progress', completedAt: null, revisionStage: 0, nextRevisionDate: null });
  });

  test('re-saving "completed" does not reset an ongoing schedule', () => {
    const t = applyStatus(blankTopic(), 'completed', base);
    advanceRevision(t, base);
    applyStatus(t, 'completed', new Date('2026-02-01'));
    expect(t.revisionStage).toBe(1);
  });

  test('four revisions lead to mastery (no next date)', () => {
    const t = applyStatus(blankTopic(), 'completed', base);
    for (let i = 0; i < 4; i += 1) advanceRevision(t, base);
    expect(t.revisionStage).toBe(4);
    expect(t.nextRevisionDate).toBeNull();
  });

  test('progress maps to status: 0 not started, 1-99 in progress, 100 completed', () => {
    expect(statusForProgress(0)).toBe('not_started');
    expect(statusForProgress(50)).toBe('in_progress');
    expect(statusForProgress(100)).toBe('completed');
  });

  test('applyProgress(100) completes and schedules; applyProgress(40) clears it again', () => {
    const t = applyProgress(blankTopic(), 100, base);
    expect(t).toMatchObject({ status: 'completed', progress: 100, revisionStage: 0 });
    expect(t.nextRevisionDate).not.toBeNull();
    applyProgress(t, 40, base);
    expect(t).toMatchObject({ status: 'in_progress', progress: 40, nextRevisionDate: null });
  });

  test('status changes keep progress consistent', () => {
    expect(applyStatus(blankTopic(), 'completed', base).progress).toBe(100);
    expect(applyStatus(blankTopic(), 'in_progress').progress).toBe(25);
    const t = applyStatus(blankTopic(), 'completed', base);
    expect(applyStatus(t, 'not_started').progress).toBe(0);
  });
});
