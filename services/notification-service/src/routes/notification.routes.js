const express = require('express');
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

// GET /api/notifications - get notifications for current user
router.get('/', authenticate, async (req, res) => {
    try {
        const { page = 1, limit = 20, unread } = req.query;
        const filter = { userId: req.user.id };
        if (unread === 'true') filter.read = false;

        const skip = (Number(page) - 1) * Number(limit);
        const [notifications, total, unreadCount] = await Promise.all([
            Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
            Notification.countDocuments(filter),
            Notification.countDocuments({ userId: req.user.id, read: false }),
        ]);

        res.json({ notifications, total, unreadCount, page: Number(page), pages: Math.ceil(total / Number(limit)) });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
});

// PUT /api/notifications/:id/read - mark one as read
router.put('/:id/read', authenticate, async (req, res) => {
    try {
        const n = await Notification.findOneAndUpdate(
            { _id: req.params.id, userId: req.user.id },
            { read: true },
            { new: true }
        );
        if (!n) return res.status(404).json({ error: 'Notification not found' });
        res.json(n);
    } catch (err) {
        res.status(500).json({ error: 'Failed to mark as read' });
    }
});

// PUT /api/notifications/read-all - mark all as read
router.put('/read-all', authenticate, async (req, res) => {
    try {
        await Notification.updateMany({ userId: req.user.id, read: false }, { read: true });
        res.json({ message: 'All notifications marked as read' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to mark all as read' });
    }
});

module.exports = router;
