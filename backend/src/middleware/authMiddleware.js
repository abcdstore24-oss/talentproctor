/**
 * Authentication Middleware
 * Verifies JWT tokens and attaches user to request
 */

const { verifyAccessToken, verifyRefreshToken, extractToken } = require('../utils/jwtHelper');
const User = require('../models/User');

/**
 * Authenticate user using JWT
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const token = extractToken(req.headers.authorization);
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    // Verify token
    const decoded = verifyAccessToken(token);
    
    // Get user from database
    const user = await User.getById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. User not found.',
      });
    }

    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated.',
      });
    }

    // Attach user to request
    req.user = user;
    req.userId = user.user_id;
    req.userRole = user.role;
    
    next();
  } catch (error) {
    console.error('Authentication error:', error.message);
    
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
};

/**
 * Authenticate using a refresh token (used only by POST /auth/refresh)
 * Reads from Authorization header (Bearer <refreshToken>)
 */
const authenticateRefreshToken = async (req, res, next) => {
  try {
    const token = extractToken(req.headers.authorization);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token not provided.',
      });
    }

    // Verify as a refresh token (different secret)
    const decoded = verifyRefreshToken(token);

    const user = await User.getById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid refresh token. User not found.',
      });
    }

    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated.',
      });
    }

    req.user = user;
    req.userId = user.user_id;
    req.userRole = user.role;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired refresh token. Please log in again.',
    });
  }
};


const optionalAuthenticate = async (req, res, next) => {
  try {
    const token = extractToken(req.headers.authorization);
    
    if (token) {
      const decoded = verifyAccessToken(token);
      const user = await User.getById(decoded.userId);
      
      if (user && user.is_active) {
        req.user = user;
        req.userId = user.user_id;
        req.userRole = user.role;
      }
    }
  } catch (error) {
    // Silently fail - authentication is optional
    console.log('Optional auth failed:', error.message);
  }
  
  next();
};

module.exports = {
  authenticate,
  authenticateRefreshToken,
  optionalAuthenticate,
};