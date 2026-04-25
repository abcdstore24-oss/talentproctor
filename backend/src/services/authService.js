/**
 * Authentication Service
 * Business logic for user authentication
 */

const User = require('../models/User');
const { hashPassword, comparePassword } = require('../utils/passwordHelper');
const { generateAccessToken, generateRefreshToken } = require('../utils/jwtHelper');

class AuthService {
  /**
   * Register a new user
   */
  static async register({ email, password, full_name, role, phone, organization }) {
    // Hard backstop: public registration can never create admin/recruiter accounts.
    // Those must be created via the admin user-management panel.
    const allowedPublicRoles = ['candidate'];
    const requestedRole = role || 'candidate';
    if (!allowedPublicRoles.includes(requestedRole)) {
      throw new Error('Admin and recruiter accounts must be created by an administrator.');
    }

    // Check if email already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      throw new Error('Email already registered');
    }

    // Hash password
    const password_hash = await hashPassword(password);

    // Create user
    const userId = await User.create({
      email,
      password_hash,
      full_name,
      role: role || 'candidate', // Default role
      phone,
      organization,
    });

    // Get created user (without password)
    const user = await User.getById(userId);

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user.user_id,
      email: user.email,
      role: user.role,
    });

    const refreshToken = generateRefreshToken({
      userId: user.user_id,
    });

    return {
      user,
      accessToken,
      refreshToken,
    };
  }

  /**
   * Login user
   */
  static async login(email, password) {
    // Find user by email
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Check if user is active
    if (!user.is_active) {
      throw new Error('Account is deactivated. Please contact administrator.');
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, user.password_hash);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user.user_id,
      email: user.email,
      role: user.role,
    });

    const refreshToken = generateRefreshToken({
      userId: user.user_id,
    });

    // Remove password from user object
    const { password_hash, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      accessToken,
      refreshToken,
    };
  }

  /**
   * Get current user info
   */
  static async getCurrentUser(userId) {
    const user = await User.getById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    return user;
  }

  /**
   * Refresh access token
   */
  static async refreshToken(userId) {
    const user = await User.getById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (!user.is_active) {
      throw new Error('Account is deactivated');
    }

    // Generate new access token
    const accessToken = generateAccessToken({
      userId: user.user_id,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken,
    };
  }

  /**
   * Change password
   */
  static async changePassword(userId, currentPassword, newPassword) {
    // Get user with password
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Verify current password
    const isPasswordValid = await comparePassword(currentPassword, user.password_hash);
    if (!isPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword);

    // Update password
    await User.updatePassword(userId, newPasswordHash);

    return true;
  }

  /**
   * Validate user credentials (for testing)
   */
  static async validateCredentials(email, password) {
    const user = await User.findByEmail(email);
    if (!user) {
      return false;
    }

    return await comparePassword(password, user.password_hash);
  }
}

module.exports = AuthService;