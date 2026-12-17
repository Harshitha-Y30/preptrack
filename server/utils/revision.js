/**
 * Spaced-repetition scheduling (pure functions, no database access).
 *
 * A topic that is marked "completed" is due for revision after 1, 3, 7 and 15 days.
 * `revisionStage` counts how many revisions are already done (0..4).
 * After the 4th revision the topic is "mastered" and has no next date.
 */
const INTERVALS_IN_DAYS = [1, 3, 7, 15];
const MAX_STAGE = INTERVALS_IN_DAYS.length;

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Date of the next revision for a given stage, or null when mastered. */
function nextRevisionDate(stage, from = new Date()) {
  if (stage >= MAX_STAGE) return null;
  return addDays(from, INTERVALS_IN_DAYS[stage]);
}

/** Mutates the topic for a status change and keeps the revision fields consistent. */
function applyStatus(topic, status, now = new Date()) {
  const wasCompleted = topic.status === 'completed';
  topic.status = status;
  // Keep the progress bar consistent with the status.
  if (status === 'completed') topic.progress = 100;
  else if (status === 'not_started') topic.progress = 0;
  else if (!(topic.progress >= 1 && topic.progress <= 99)) topic.progress = 25;

  if (status === 'completed') {
    if (!wasCompleted || !topic.completedAt) {
      topic.completedAt = now;
      topic.revisionStage = 0;
      topic.nextRevisionDate = nextRevisionDate(0, now);
    }
  } else {
    topic.completedAt = null;
    topic.revisionStage = 0;
    topic.nextRevisionDate = null;
  }
  return topic;
}

/** 0 = not started, 100 = completed, anything in between = in progress. */
function statusForProgress(progress) {
  if (progress >= 100) return 'completed';
  if (progress <= 0) return 'not_started';
  return 'in_progress';
}

/** Sets the progress percentage and derives the status (and revision schedule) from it. */
function applyProgress(topic, progress, now = new Date()) {
  applyStatus(topic, statusForProgress(progress), now);
  topic.progress = progress;
  return topic;
}

/** Records one finished revision and schedules the next one. */
function advanceRevision(topic, now = new Date()) {
  topic.revisionStage += 1;
  topic.nextRevisionDate = nextRevisionDate(topic.revisionStage, now);
  return topic;
}

module.exports = { INTERVALS_IN_DAYS, MAX_STAGE, addDays, nextRevisionDate, statusForProgress, applyStatus, applyProgress, advanceRevision };
