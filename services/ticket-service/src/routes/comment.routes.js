const express = require('express');
const Comment = require('../models/Comment');
const Ticket = require('../models/Ticket');
const { authenticate } = require('../middleware/auth.middleware');
const { publishEvent } = require('../utils/rabbitmq');

const router = express.Router();

// GET /api/tickets/:id/comments - get all comments for a ticket
router.get('/:id/comments', authenticate, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id);
        if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
        if (req.user.role === 'customer' && ticket.customerId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

        const comments = await Comment.find({ ticketId: req.params.id }).sort({ createdAt: 1 });
        res.json(comments);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch comments' });
    }
});

// POST /api/tickets/:id/comments - add a comment
router.post('/:id/comments', authenticate, async (req, res) => {
    try {
        const { content, authorName } = req.body;
        if (!content?.trim()) return res.status(400).json({ error: 'Content is required' });

        const ticket = await Ticket.findById(req.params.id);
        if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
        if (req.user.role === 'customer' && ticket.customerId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

        const comment = await Comment.create({
            ticketId: req.params.id,
            authorId: req.user.id,
            authorName: authorName || req.user.name || 'Unknown',
            authorRole: req.user.role,
            content,
        });

        // Auto-set to in-progress on first agent reply
        if (req.user.role === 'agent' && ticket.status === 'open') {
            await Ticket.findByIdAndUpdate(req.params.id, { status: 'in-progress' });
        }

        publishEvent('ticket.commented', {
            ticketId: ticket._id,
            customerId: ticket.customerId,
            commentAuthorRole: req.user.role,
            content,
        });

        res.status(201).json(comment);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to post comment' });
    }
});

module.exports = router;
