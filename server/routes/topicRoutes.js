const router = require('express').Router();
const c = require('../controllers/topicController');
const { protect } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');
const schemas = require('../validators/schemas');

router.use(protect);

router.get('/', validate(schemas.topicQuery, 'query'), c.list);
router.post('/', validate(schemas.createTopic), c.create);

// Fixed paths must be declared before "/:id" or Express would treat them as ids.
router.get('/subjects', c.subjects);
router.get('/due', validate(schemas.dueQuery, 'query'), c.due);

router.patch('/:id', validateObjectId(), validate(schemas.updateTopic), c.update);
router.post('/:id/revise', validateObjectId(), c.revise);
router.delete('/:id', validateObjectId(), c.remove);

module.exports = router;
