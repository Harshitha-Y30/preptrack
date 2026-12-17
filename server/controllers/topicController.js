const Topic = require('../models/Topic');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { applyStatus, applyProgress, advanceRevision } = require('../utils/revision');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findOwned = async (req) => {
  // Filtering by user means another user's topic looks like it does not exist (404, not 403).
  const topic = await Topic.findOne({ _id: req.params.id, user: req.user._id });
  if (!topic) throw new AppError('Topic not found', 404);
  return topic;
};

exports.list = asyncHandler(async (req, res) => {
  const { subject, status, q } = req.valid.query;
  const filter = { user: req.user._id };
  if (subject) filter.subject = subject;
  if (status) filter.status = status;
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };

  const topics = await Topic.find(filter).sort({ subject: 1, createdAt: -1 });
  res.json({ success: true, data: { topics } });
});

exports.subjects = asyncHandler(async (req, res) => {
  const subjects = await Topic.distinct('subject', { user: req.user._id });
  res.json({ success: true, data: { subjects: subjects.sort((a, b) => a.localeCompare(b)) } });
});

exports.due = asyncHandler(async (req, res) => {
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  const before = req.valid?.query?.before || endOfToday;

  const topics = await Topic.find({
    user: req.user._id,
    status: 'completed',
    nextRevisionDate: { $ne: null, $lte: before },
  }).sort({ nextRevisionDate: 1 });
  res.json({ success: true, data: { topics } });
});

exports.create = asyncHandler(async (req, res) => {
  const { status = 'not_started', progress, ...rest } = req.valid.body;
  const topic = new Topic({ ...rest, user: req.user._id });
  // Progress wins when both are sent, because the status is derived from it.
  if (progress !== undefined) applyProgress(topic, progress);
  else applyStatus(topic, status);
  await topic.save();
  res.status(201).json({ success: true, data: { topic } });
});

exports.update = asyncHandler(async (req, res) => {
  const topic = await findOwned(req);
  const { status, progress, ...fields } = req.valid.body;
  topic.set(fields);
  if (progress !== undefined) applyProgress(topic, progress);
  else if (status) applyStatus(topic, status);
  await topic.save();
  res.json({ success: true, data: { topic } });
});

exports.revise = asyncHandler(async (req, res) => {
  const topic = await findOwned(req);
  if (topic.status !== 'completed') throw new AppError('Only completed topics can be revised', 400);
  if (!topic.nextRevisionDate) throw new AppError('This topic is already mastered', 400);
  advanceRevision(topic);
  await topic.save();
  res.json({ success: true, data: { topic } });
});

exports.remove = asyncHandler(async (req, res) => {
  const topic = await findOwned(req);
  await topic.deleteOne();
  res.json({ success: true, data: { id: topic._id } });
});
