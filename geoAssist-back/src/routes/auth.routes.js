const router = require('express').Router();
const authController = require('../controllers/auth.controller');
const authenticate = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { loginSchema } = require('../validators/auth.validator');

router.post('/login', validate(loginSchema), authController.login); // public
router.get('/me', authenticate, authController.me);                 // any logged-in user

module.exports = router;