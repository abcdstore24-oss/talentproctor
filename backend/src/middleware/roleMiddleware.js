/**
 * Role Middleware
 * Role-based access control
 */

/**
 * Check if user has required role
 * @param {...string} allowedRoles - Allowed roles for the route
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!allowedRoles.includes(req.userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.',
        requiredRole: allowedRoles,
        yourRole: req.userRole,
      });
    }

    next();
  };
};

/**
 * Admin only access
 */
const adminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (req.userRole !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.',
    });
  }

  next();
};

/**
 * Recruiter only access
 */
const recruiterOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (req.userRole !== 'recruiter') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Recruiter privileges required.',
    });
  }

  next();
};

/**
 * Candidate only access
 */
const candidateOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (req.userRole !== 'candidate') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Candidate access only.',
    });
  }

  next();
};

/**
 * Admin or Recruiter access
 */
const adminOrRecruiter = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  if (req.userRole !== 'admin' && req.userRole !== 'recruiter') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Recruiter privileges required.',
    });
  }

  next();
};

module.exports = {
  authorize,
  adminOnly,
  recruiterOnly,
  candidateOnly,
  adminOrRecruiter,
};
