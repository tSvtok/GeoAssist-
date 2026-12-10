const router = require('express').Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.use('/auth', require('./auth.routes'));
router.use('/secteurs', require('./secteur.routes'));
router.use('/sites', require('./site.routes'));
router.use('/techniciens', require('./technicien.routes'));
router.use('/interventions', require('./intervention.routes'));
router.use('/statistiques', require('./statistique.routes'));

module.exports = router;