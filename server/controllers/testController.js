const TestAttempt = require('../models/TestAttempt');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  const tests = await TestAttempt.find({ user: req.user._id }).sort({ date: -1, createdAt: -1 });
  res.json({ success: true, data: { tests } });
});

exports.create = asyncHandler(async (req, res) => {
  const test = await TestAttempt.create({ ...req.valid.body, user: req.user._id });
  res.status(201).json({ success: true, data: { test } });
});

exports.remove = asyncHandler(async (req, res) => {
  const test = await TestAttempt.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!test) throw new AppError('Test not found', 404);
  res.json({ success: true, data: { id: test._id } });
});
