const User = require('../models/User');
const AppError = require('../utils/AppError');
const escapeRegex = require('../utils/escapeRegex');

const ADDRESS_FIELDS = [
  'label', 'fullName', 'line1', 'line2', 'city',
  'county', 'postcode', 'country', 'phone', 'isDefault',
];
const pickAddress = (data) =>
  Object.fromEntries(
    Object.entries(data || {}).filter(([k]) => ADDRESS_FIELDS.includes(k))
  );

class UserService {
  async getUserById(id) {
    const user = await User.findById(id);
    if (!user) throw AppError.notFound('User');
    return user;
  }

  async updateProfile(userId, updateData) {
    const allowedFields = ['name', 'phone', 'avatar'];
    const filteredData = {};
    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field];
      }
    });

    const user = await User.findByIdAndUpdate(userId, filteredData, {
      new: true,
      runValidators: true,
    });

    if (!user) throw AppError.notFound('User');
    return user;
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId).select('+password');
    if (!user) throw AppError.notFound('User');

    if (!user.password) {
      throw AppError.badRequest(
        'Cannot change password for Google Sign-In accounts'
      );
    }

    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) {
      throw AppError.unauthorized('Current password is incorrect');
    }

    user.password = newPassword;
    await user.save();
    return user;
  }

  async addAddress(userId, rawAddress) {
    const addressData = pickAddress(rawAddress);
    const user = await User.findById(userId);
    if (!user) throw AppError.notFound('User');

    // If this is the first address or marked as default, ensure only one default
    if (addressData.isDefault || user.addresses.length === 0) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
      addressData.isDefault = true;
    }

    user.addresses.push(addressData);
    await user.save();
    return user.addresses;
  }

  async updateAddress(userId, addressId, rawAddress) {
    const addressData = pickAddress(rawAddress);
    const user = await User.findById(userId);
    if (!user) throw AppError.notFound('User');

    const address = user.addresses.id(addressId);
    if (!address) throw AppError.notFound('Address');

    if (addressData.isDefault) {
      user.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    Object.assign(address, addressData);
    await user.save();
    return user.addresses;
  }

  async deleteAddress(userId, addressId) {
    const user = await User.findById(userId);
    if (!user) throw AppError.notFound('User');

    const address = user.addresses.id(addressId);
    if (!address) throw AppError.notFound('Address');

    const wasDefault = address.isDefault;
    user.addresses.pull(addressId);

    // If deleted address was default, make the first remaining one default
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();
    return user.addresses;
  }

  async getAllUsers(query = {}) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (['customer', 'admin'].includes(query.role)) filter.role = query.role;
    if (typeof query.search === 'string' && query.search.trim()) {
      const re = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ name: re }, { email: re }];
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort('-createdAt').skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async updateUserRole(userId, role, actingUserId) {
    if (!['customer', 'admin'].includes(role)) {
      throw AppError.badRequest('Role must be "customer" or "admin"');
    }
    if (String(userId) === String(actingUserId) && role !== 'admin') {
      throw AppError.badRequest('You cannot remove your own admin role');
    }
    const user = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true, runValidators: true }
    );
    if (!user) throw AppError.notFound('User');
    return user;
  }
}

module.exports = new UserService();
