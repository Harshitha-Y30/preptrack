const router = require('express').Router();
const c = require('../controllers/testController');
const { protect } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.use(protect);

router.get('/', c.list);
router.post('/', validate(schemas.createTest), c.create);
router.delete('/:id', validateObjectId(), c.remove);

module.exports = router;
