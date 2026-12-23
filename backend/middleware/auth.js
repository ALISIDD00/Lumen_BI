const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'REPLACE_WITH_ENV_JWT_SECRET';
if (!process.env.JWT_SECRET) {
  console.warn('[Auth] JWT_SECRET is not set in environment variables. Set JWT_SECRET in your .env file.');
}

/**
 * Middleware to authenticate requests using JWT
 */
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ error: 'User not found or token invalid.' });
    }

    req.user = user;
    req.user.userId = user._id;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.', details: err.message });
  }
};

/**
 * Middleware to restrict endpoints to Admin role
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Access denied. Requires Admin privileges.' });
  }
  next();
};

module.exports = {
  verifyToken,
  requireAdmin,
};

