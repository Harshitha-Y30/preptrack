const router = require('express').Router();
const { list, apply } = require('../controllers/templateController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', list);
router.post('/:id/apply', apply);

module.exports = router;
