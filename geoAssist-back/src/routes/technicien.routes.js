const router = require('express').Router();
const ROLES = require('../constants/roles');
const controller = require('../controllers/technicien.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { positionSchema, disponibiliteSchema } = require('../validators/technicien.validator');

router.use(authenticate, authorizeRoles(ROLES.TECHNICIEN));

router.patch('/me/position', validate(positionSchema), controller.updatePosition);
router.patch('/me/disponibilite', validate(disponibiliteSchema), controller.setDisponibilite);

module.exports = router;