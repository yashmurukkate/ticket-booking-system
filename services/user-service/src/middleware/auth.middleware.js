const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
    // Extract from x-forwarded headers set by gateway or from Authorization header directly
    const userId = req.headers['x-user-id'];
    const userRole = req.headers['x-user-role'];

    if (userId && userRole) {
        req.user = { id: userId, role: userRole };
        return next();
    }

    // Fallback: parse JWT directly (for direct access without gateway)
    const authHeader = req.headers['authorization'];
    if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });

    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkey');
        req.user = { id: decoded.id, role: decoded.role, email: decoded.email, name: decoded.name };
        next();
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
};

const authorize = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
    next();
};

module.exports = { authenticate, authorize };
