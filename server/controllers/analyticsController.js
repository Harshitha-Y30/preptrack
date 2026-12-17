const Topic = require('../models/Topic');
const TestAttempt = require('../models/TestAttempt');
const asyncHandler = require('../utils/asyncHandler');

const round1 = (expr) => ({ $round: [expr, 1] });
const percentOf = (num, den) => ({ $cond: [{ $gt: [den, 0] }, round1({ $multiply: [{ $divide: [num, den] }, 100] }), 0] });

/** Topic counts per subject, computed in MongoDB with $group + conditional sums. */
const subjectProgress = (user) =>
  Topic.aggregate([
    { $match: { user } },
    {
      $group: {
        _id: '$subject',
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
        notStarted: { $sum: { $cond: [{ $eq: ['$status', 'not_started'] }, 1, 0] } },
      },
    },
    { $project: { _id: 0, subject: '$_id', total: 1, completed: 1, inProgress: 1, notStarted: 1, percent: percentOf('$completed', '$total') } },
    { $sort: { subject: 1 } },
  ]);

/**
 * Weak areas: $unwind the per-subject scores of every test, then $group by subject.
 * We use a WEIGHTED average (sum of marks / sum of max) so a 10-mark quiz does not
 * count as much as a 100-mark paper. Lowest average comes first.
 */
const weakAreas = (user, limit = 5) =>
  TestAttempt.aggregate([
    { $match: { user } },
    { $unwind: '$subjectScores' },
    {
      $group: {
        _id: '$subjectScores.subject',
        marks: { $sum: '$subjectScores.marks' },
        max: { $sum: '$subjectScores.max' },
        attempts: { $sum: 1 },
      },
    },
    { $project: { _id: 0, subject: '$_id', attempts: 1, avgPercent: percentOf('$marks', '$max') } },
    { $sort: { avgPercent: 1, subject: 1 } },
    { $limit: limit },
  ]);

const scoreTrend = (user, limit = 20) =>
  TestAttempt.aggregate([
    { $match: { user } },
    { $sort: { date: -1 } },
    { $limit: limit },
    { $sort: { date: 1 } },
    { $project: { _id: 0, id: '$_id', name: 1, date: 1, percent: percentOf('$totalScore', '$maxScore') } },
  ]);

exports.summary = asyncHandler(async (req, res) => {
  const user = req.user._id;
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const [progress, weak, trend, dueCount, testCount] = await Promise.all([
    subjectProgress(user),
    weakAreas(user),
    scoreTrend(user),
    Topic.countDocuments({ user, status: 'completed', nextRevisionDate: { $ne: null, $lte: endOfToday } }),
    TestAttempt.countDocuments({ user }),
  ]);

  const totals = progress.reduce(
    (t, s) => ({
      topics: t.topics + s.total,
      completed: t.completed + s.completed,
      inProgress: t.inProgress + s.inProgress,
      notStarted: t.notStarted + s.notStarted,
    }),
    { topics: 0, completed: 0, inProgress: 0, notStarted: 0 }
  );
  const averageScore = trend.length ? Math.round((trend.reduce((s, t) => s + t.percent, 0) / trend.length) * 10) / 10 : null;

  res.json({
    success: true,
    data: {
      totals: { ...totals, dueToday: dueCount, tests: testCount, averageScore },
      subjectProgress: progress,
      scoreTrend: trend,
      weakAreas: weak,
    },
  });
});

// Reused by the notification builder.
exports.queries = { subjectProgress, weakAreas, scoreTrend };
