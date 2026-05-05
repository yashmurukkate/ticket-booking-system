const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
    const userId = req.headers['x-user-id'];
    const userRole = req.headers['x-user-role'];
    if (userId && userRole) {
        req.user = { id: userId, role: userRole };
        return next();
    }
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

module.exports = { authenticate };
