const Topic = require('../models/Topic');
const TestAttempt = require('../models/TestAttempt');
const asyncHandler = require('../utils/asyncHandler');
const { buildNotifications } = require('../utils/notifications');
const { queries } = require('./analyticsController');

/**
 * The client sends "today" and "before" (end of its local day) so that
 * "due today" and the exam countdown follow the student's timezone.
 */
exports.list = asyncHandler(async (req, res) => {
  const user = req.user;
  const query = req.valid?.query || {};
  const today = query.today || new Date().toISOString().slice(0, 10);
  const endOfDay = new Date();
  endOfDay.setUTCHours(23, 59, 59, 999);
  const before = query.before || endOfDay;
  const todayStart = new Date(before.getTime() - 24 * 3600 * 1000 + 1);

  const [dueTopics, progress, weakAreas, lastTest, testCount] = await Promise.all([
    Topic.find({ user: user._id, status: 'completed', nextRevisionDate: { $ne: null, $lte: before } })
      .sort({ nextRevisionDate: 1 })
      .select('title subject nextRevisionDate')
      .lean(),
    queries.subjectProgress(user._id),
    queries.weakAreas(user._id, 5),
    TestAttempt.findOne({ user: user._id }).sort({ date: -1 }).select('date').lean(),
    TestAttempt.countDocuments({ user: user._id }),
  ]);

  const totals = progress.reduce((t, s) => ({ topics: t.topics + s.total, completed: t.completed + s.completed }), { topics: 0, completed: 0 });

  const notifications = buildNotifications({
    today,
    todayStart,
    dueTopics,
    exam: user.exam,
    totals,
    weakAreas,
    lastTestDate: lastTest?.date,
    testCount,
  });
  res.json({ success: true, data: { notifications } });
});
