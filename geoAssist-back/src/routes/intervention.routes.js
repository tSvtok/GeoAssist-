const router = require('express').Router();
const ROLES = require('../constants/roles');
const controller = require('../controllers/intervention.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { idParamSchema } = require('../validators/common.validator');
const {
  createInterventionSchema,
  listInterventionsQuerySchema,
  addNoteSchema,
} = require('../validators/intervention.validator');

router.use(authenticate);

router.get('/', validate(listInterventionsQuerySchema, 'query'), controller.list); // client or technician
router.post('/', authorizeRoles(ROLES.CLIENT), validate(createInterventionSchema), controller.create);

// NOTE: static routes such as GET /proches must be declared BEFORE '/:id'

router.get('/:id', validate(idParamSchema, 'params'), controller.getDetail);
router.post('/:id/notes', validate(idParamSchema, 'params'), validate(addNoteSchema), controller.addNote);

module.exports = router;