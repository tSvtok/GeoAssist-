const router = require('express').Router();
const ROLES = require('../constants/roles');
const controller = require('../controllers/site.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { idParamSchema } = require('../validators/common.validator');
const { createSiteSchema, updateSiteSchema } = require('../validators/site.validator');

router.use(authenticate, authorizeRoles(ROLES.CLIENT));

router.get('/', controller.list);
router.post('/', validate(createSiteSchema), controller.create);
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateSiteSchema), controller.update);

module.exports = router;