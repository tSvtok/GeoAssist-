const router = require('express').Router();
const ROLES = require('../constants/roles');
const controller = require('../controllers/statistique.controller');
const authenticate = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { statistiquesQuerySchema } = require('../validators/statistique.validator');

router.use(authenticate, authorizeRoles(ROLES.CLIENT));

router.get('/secteurs', validate(statistiquesQuerySchema, 'query'), controller.parSecteur);

module.exports = router;