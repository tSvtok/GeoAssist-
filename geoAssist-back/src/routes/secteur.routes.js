const router = require('express').Router();
const ROLES = require('../constants/roles');
const controller = require('../controllers/secteur.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { listSecteursQuerySchema } = require('../validators/secteur.validator');

router.use(authenticate, authorizeRoles(ROLES.CLIENT));

router.get('/', validate(listSecteursQuerySchema, 'query'), controller.list);

module.exports = router;