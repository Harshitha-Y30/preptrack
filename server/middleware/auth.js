const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/** Requires a valid "Authorization: Bearer <token>" header and attaches req.user. */
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new AppError('Please log in to continue', 401);

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    throw new AppError(err.name === 'TokenExpiredError' ? 'Your session has expired. Please log in again' : 'Invalid token', 401);
  }

  const user = await User.findById(payload.id);
  if (!user) throw new AppError('This account no longer exists', 401);
  req.user = user;
  next();
});

module.exports = { protect };
