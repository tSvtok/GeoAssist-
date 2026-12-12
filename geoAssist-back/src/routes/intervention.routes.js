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
  prochesQuerySchema,
  priseEnChargeSchema,
  changerStatutSchema,
} = require('../validators/intervention.validator');

router.use(authenticate);

router.get('/', validate(listInterventionsQuerySchema, 'query'), controller.list); // client or technician
router.post('/', authorizeRoles(ROLES.CLIENT), validate(createInterventionSchema), controller.create);

router.get('/carte', authorizeRoles(ROLES.TECHNICIEN), controller.carte);

// static route: declared BEFORE '/:id', otherwise "proches" would be read as an id
router.get('/proches', authorizeRoles(ROLES.TECHNICIEN), validate(prochesQuerySchema, 'query'), controller.proches);

router.get('/:id', validate(idParamSchema, 'params'), controller.getDetail);
router.patch(
  '/:id/prise-en-charge',
  authorizeRoles(ROLES.TECHNICIEN),
  validate(idParamSchema, 'params'),
  validate(priseEnChargeSchema),
  controller.priseEnCharge
);
router.patch(
  '/:id/statut',
  authorizeRoles(ROLES.TECHNICIEN),
  validate(idParamSchema, 'params'),
  validate(changerStatutSchema),
  controller.changerStatut
);
router.post('/:id/notes', validate(idParamSchema, 'params'), validate(addNoteSchema), controller.addNote);

module.exports = router;