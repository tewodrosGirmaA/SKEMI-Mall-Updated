const jwt = require('jsonwebtoken');

/**
 * Middleware to authenticate JWT token
 */
const auth = (req, res, next) => {
  // Get token from header or query parameter
  let token = req.header('Authorization')?.replace('Bearer ', '');
  
  // If no token in header, check query parameter (for admin pages)
  if (!token) {
    token = req.query.token;
  }
  
  // If still no token, check cookies
  if (!token) {
    token = req.cookies?.token;
  }

  // Check if no token
  if (!token) {
    return res.status(401).json({ success: false, message: 'No token, authorization denied' });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Add user from payload to request
    req.user = decoded.user;
    next();
  } catch (err) {
    res.status(401).json({ success: false, message: 'Token is not valid' });
  }
};

/**
 * Middleware to check if user is admin
 */
const admin = (req, res, next) => {
  // Check if user is admin
  if (!req.user.is_admin) {
    return res.status(403).json({ success: false, message: 'Access denied. Admin privileges required.' });
  }
  next();
};

module.exports = { auth, admin };

