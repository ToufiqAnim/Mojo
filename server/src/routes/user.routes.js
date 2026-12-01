const router = require('express').Router();
const userController = require('../controllers/user.controller');
const { protect } = require('../middleware/auth');
const admin = require('../middleware/admin');
const validate = require('../middleware/validate');
const {
  updateProfileValidator,
  changePasswordValidator,
  addressValidator,
} = require('../validators/auth.validator');

// All user routes require authentication
router.use(protect);

router.get('/profile', userController.getProfile);
router.put('/profile', updateProfileValidator, validate, userController.updateProfile);
router.put('/password', changePasswordValidator, validate, userController.changePassword);

router.get('/addresses', userController.getAddresses);
router.post('/addresses', addressValidator, validate, userController.addAddress);
router.put('/addresses/:id', addressValidator, validate, userController.updateAddress);
router.delete('/addresses/:id', userController.deleteAddress);

// Admin routes
router.get('/', admin, userController.getAllUsers);
router.get('/:id', admin, userController.getUserById);
router.put('/:id', admin, userController.updateUser);

module.exports = router;
