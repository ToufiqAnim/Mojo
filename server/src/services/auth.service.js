const crypto = require('crypto');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const emailService = require('./email.service');

class AuthService {
  async register({ name, email, password }) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw AppError.conflict('An account with this email already exists');
    }

    let user;
    try {
      user = await User.create({ name, email, password, termsAcceptedAt: new Date() });
    } catch (err) {
      if (err.code === 11000) {
        throw AppError.conflict('An account with this email already exists');
      }
      throw err;
    }

    // Send welcome email (non-blocking)
    emailService.sendWelcomeEmail(email, name).catch((err) => {
      console.error('Failed to send welcome email:', err.message);
    });

    return user;
  }

  async login({ email, password }) {
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      throw AppError.unauthorized('Invalid email or password');
    }

    if (!user.password) {
      throw AppError.unauthorized(
        'This account uses Google Sign-In. Please log in with Google.'
      );
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    return user;
  }

  async forgotPassword(email) {
    const user = await User.findOne({ email }).select('+password');
    // Don't reveal whether the account exists / how it signs in — return success anyway
    if (!user || !user.password) return;

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    try {
      await emailService.sendPasswordResetEmail(email, resetToken);
    } catch (err) {
      // Log the real reason (e.g. SMTP timeout / blocked port) so it shows up in the host's logs
      console.error('Password reset email failed:', err.message);
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
      throw AppError.internal('Failed to send password reset email');
    }
  }

  async resetPassword(token, newPassword) {
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      throw AppError.badRequest('Invalid or expired reset token');
    }

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    return user;
  }
}

module.exports = new AuthService();
