const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { register, login, me, updateProfile } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');

// Slows down password guessing. Disabled in tests so they can register many users quickly.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many attempts. Try again in a few minutes' },
});

router.post('/register', limiter, validate(schemas.register), register);
router.post('/login', limiter, validate(schemas.login), login);
router.get('/me', protect, me);
router.patch('/profile', protect, validate(schemas.profile), updateProfile);

module.exports = router;
