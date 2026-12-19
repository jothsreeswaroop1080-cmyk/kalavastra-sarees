import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import {
  hashPassword,
  comparePassword,
  signToken,
  createResetToken,
  hashResetToken,
} from '../utils/helpers.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logActivity } from '../services/activityService.js';

export const registerCustomer = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  const normalizedEmail = String(email).toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: (phone || '').trim(),
    passwordHash,
    role: 'customer',
    lastLoginAt: new Date(),
  });

  const token = signToken(user);

  await logActivity({
    actor: user,
    action: 'customer_registered',
    entityType: 'User',
    entityId: user._id,
    summary: `New customer registered: ${user.email}`,
  });

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toSafeJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, portalRole } = req.body;
  const normalizedEmail = String(email || '').toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('This account has been deactivated. Contact store administration.', 403);
  }

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (portalRole && user.role !== portalRole) {
    throw new AppError(
      `This portal is restricted to ${portalRole} accounts. Please use the appropriate sign-in page.`,
      403
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: user.toSafeJSON(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name) req.user.name = String(name).trim();
  if (phone !== undefined) req.user.phone = String(phone).trim();
  await req.user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: req.user.toSafeJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const isMatch = await comparePassword(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.passwordHash = await hashPassword(newPassword);
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const normalizedEmail = String(req.body.email || '').toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    // Return uniform response to avoid email enumeration
    return res.json({
      success: true,
      message: 'If an account matches this email, password reset instructions have been prepared.',
    });
  }

  const { rawToken, hashedToken } = createResetToken();
  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  const clientBase = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = `${clientBase}/reset-password?token=${rawToken}`;

  res.json({
    success: true,
    message:
      'Password reset token generated. Because paid email APIs are excluded in free-tier demo mode, use the direct reset link below.',
    demoResetToken: process.env.NODE_ENV !== 'production' ? rawToken : undefined,
    demoResetUrl: process.env.NODE_ENV !== 'production' ? resetUrl : undefined,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const hashedToken = hashResetToken(token);

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new AppError('Reset link is invalid or has expired.', 400);
  }

  user.passwordHash = await hashPassword(newPassword);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Your password has been reset. You may now sign in.',
  });
});

export const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(25);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  res.json({ success: true, notifications, unreadCount });
});

export const markNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true, message: 'Notifications marked as read.' });
});
