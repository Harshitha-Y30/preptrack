const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');

const sendAuth = (res, user, status = 200) =>
  res.status(status).json({ success: true, data: { token: signToken(user._id), user } });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.valid.body;
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  sendAuth(res, user, 201);
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for unknown email and wrong password so accounts cannot be enumerated.
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new AppError('Incorrect email or password', 401);
  sendAuth(res, user);
});

/** Sets or clears the exam name and date. Send null to clear a field. */
exports.updateProfile = asyncHandler(async (req, res) => {
  const { examName, examDate } = req.valid.body;
  const user = req.user;
  if (examName !== undefined) user.set('exam.name', examName === null ? undefined : examName);
  if (examDate !== undefined) user.set('exam.date', examDate === null ? undefined : examDate);
  await user.save();
  res.json({ success: true, data: { user } });
});

exports.me = (req, res) => res.json({ success: true, data: { user: req.user } });
