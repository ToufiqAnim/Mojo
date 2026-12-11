const router = require('express').Router();
const settingsController = require('../controllers/settings.controller');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');

router.get('/', settingsController.getSettings);
router.get('/admin', protect, admin, settingsController.getSettingsAdmin);
router.put('/', protect, admin, settingsController.updateSettings);

module.exports = router;
