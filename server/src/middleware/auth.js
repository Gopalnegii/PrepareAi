import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Verifies the Bearer JWT in the Authorization header and attaches
 * a safe user object (id, name, email, role) to req.user.
 */
export async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required. Missing or malformed Bearer token.',
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        message: 'Authentication required. Token not provided.',
      });
    }

    // Verify token strictly against JWT_SECRET from .env
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Hydrate user from DB so role changes / deleted users take effect immediately
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        message: 'User belonging to this token no longer exists.',
      });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired. Please log in again.' });
    }
    return res.status(401).json({ message: 'Invalid authentication token.' });
  }
}

/**
 * Role-Based Access Control (RBAC) middleware factory.
 * Restricts route access to users whose role is in the allowed roles list.
 *
 * @param  {...string} roles Allowed roles (e.g. 'admin', 'user')
 */
export function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: requires role [${roles.join(', ')}].`,
      });
    }

    next();
  };
}
