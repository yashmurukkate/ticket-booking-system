const express = require('express');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// GET /api/users/profile - get own profile
router.get('/profile', authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

// PUT /api/users/profile - update own profile
router.put('/profile', authenticate, async (req, res) => {
    try {
        const { name, phone, department, avatar } = req.body;
        const user = await User.findByIdAndUpdate(req.user.id, { name, phone, department, avatar }, { new: true, runValidators: true });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// GET /api/users - list all users (admin only)
router.get('/', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { role, page = 1, limit = 20, search } = req.query;
        const filter = {};
        if (role) filter.role = role;
        if (search) filter.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];

        const skip = (page - 1) * limit;
        const [users, total] = await Promise.all([
            User.find(filter).skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
            User.countDocuments(filter),
        ]);
        res.json({ users, total, page: Number(page), pages: Math.ceil(total / limit) });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// GET /api/users/agents - list all agents (admin/ticket-service)
router.get('/agents', authenticate, authorize('admin', 'agent'), async (req, res) => {
    try {
        const agents = await User.find({ role: 'agent', isActive: true }).select('name email department');
        res.json(agents);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch agents' });
    }
});

// GET /api/users/:id - get user by id (admin/agent)
router.get('/:id', authenticate, authorize('admin', 'agent'), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

// PUT /api/users/:id - toggle user active / change role (admin only)
router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { role, isActive } = req.body;
        const user = await User.findByIdAndUpdate(req.params.id, { role, isActive }, { new: true });
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update user' });
    }
});

// DELETE /api/users/:id (admin only)
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        await User.findByIdAndDelete(req.params.id);
        res.json({ message: 'User deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

module.exports = router;
