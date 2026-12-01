const asyncHandler = require('../middleware/asyncHandler');
const userService = require('../services/user.service');
const { signToken, setTokenCookie } = require('../utils/generateToken');

exports.getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfile(req.user._id, req.body);
  res.json({ success: true, data: { user }, message: 'Profile updated' });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await userService.changePassword(req.user._id, currentPassword, newPassword);
  // All older sessions are now invalid; give this device a fresh one so the user stays logged in
  setTokenCookie(res, signToken(req.user)).json({
    success: true,
    message: 'Password changed successfully. Other devices have been logged out.',
  });
});

exports.getAddresses = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { addresses: req.user.addresses } });
});

exports.addAddress = asyncHandler(async (req, res) => {
  const addresses = await userService.addAddress(req.user._id, req.body);
  res.status(201).json({ success: true, data: { addresses } });
});

exports.updateAddress = asyncHandler(async (req, res) => {
  const addresses = await userService.updateAddress(
    req.user._id,
    req.params.id,
    req.body
  );
  res.json({ success: true, data: { addresses } });
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  const addresses = await userService.deleteAddress(req.user._id, req.params.id);
  res.json({ success: true, data: { addresses } });
});

// Admin
exports.getAllUsers = asyncHandler(async (req, res) => {
  const result = await userService.getAllUsers(req.query);
  res.json({ success: true, ...result });
});

exports.getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  res.json({ success: true, data: { user } });
});

exports.updateUser = asyncHandler(async (req, res) => {
  if (req.body.role) {
    const user = await userService.updateUserRole(
      req.params.id,
      req.body.role,
      req.user._id
    );
    return res.json({ success: true, data: { user }, message: 'User updated' });
  }
  res.json({ success: true, message: 'No changes made' });
});
