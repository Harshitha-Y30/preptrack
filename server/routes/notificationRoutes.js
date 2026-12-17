const router = require('express').Router();
const { list } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.get('/', protect, validate(schemas.notificationQuery, 'query'), list);

module.exports = router;
