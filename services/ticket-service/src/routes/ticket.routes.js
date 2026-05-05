const express = require('express');
const multer = require('multer');
const path = require('path');
const { body, validationResult } = require('express-validator');
const Ticket = require('../models/Ticket');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { publishEvent } = require('../utils/rabbitmq');

const router = express.Router();

// Multer setup for file uploads
const storage = multer.diskStorage({
    destination: path.join(__dirname, '../../uploads'),
    filename: (req, file, cb) => {
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `${unique}${path.extname(file.originalname)}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|gif|pdf|doc|docx|txt|zip/;
        const valid = allowed.test(path.extname(file.originalname).toLowerCase());
        cb(valid ? null : new Error('File type not allowed'), valid);
    }
});

// POST /api/tickets - create ticket
// multer MUST come before express-validator so req.body is populated from multipart form
router.post('/', authenticate, upload.array('attachments', 5), [
    body('subject').trim().notEmpty().withMessage('Subject required'),
    body('description').notEmpty().withMessage('Description required'),
    body('category').optional().isIn(['Technical', 'Billing', 'General', 'Sales', 'Other']),
    body('priority').optional().isIn(['low', 'medium', 'high']),
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
        const { subject, description, category = 'General', priority = 'medium' } = req.body;
        const attachments = (req.files || []).map(f => ({
            filename: f.originalname,
            url: `/uploads/${f.filename}`,
            mimetype: f.mimetype,
        }));

        const ticket = await Ticket.create({
            subject, description, category, priority,
            customerId: req.user.id,
            customerName: req.user.name || '',
            customerEmail: req.user.email || '',
            attachments,
        });

        publishEvent('ticket.created', { ticketId: ticket._id, customerId: req.user.id, subject, status: 'open' });
        res.status(201).json(ticket);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to create ticket' });
    }
});

// GET /api/tickets - list tickets with filters
router.get('/', authenticate, async (req, res) => {
    try {
        const { status, priority, category, search, page = 1, limit = 20, assignedTo, from, to } = req.query;
        const filter = {};

        // Customers only see their own tickets
        if (req.user.role === 'customer') filter.customerId = req.user.id;
        // Agents see their assigned + open tickets
        if (req.user.role === 'agent') {
            // no extra filter — agents see all; frontend can filter by assignee
        }

        if (status) filter.status = status;
        if (priority) filter.priority = priority;
        if (category) filter.category = category;
        if (assignedTo) filter.assignedAgentId = assignedTo;
        if (from || to) {
            filter.createdAt = {};
            if (from) filter.createdAt.$gte = new Date(from);
            if (to) filter.createdAt.$lte = new Date(to);
        }
        if (search) {
            filter.$or = [
                { subject:       { $regex: search, $options: 'i' } },
                { customerName:  { $regex: search, $options: 'i' } },
                { customerEmail: { $regex: search, $options: 'i' } },
            ];
        }

        const skip = (Number(page) - 1) * Number(limit);
        const [tickets, total] = await Promise.all([
            Ticket.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
            Ticket.countDocuments(filter),
        ]);

        res.json({ tickets, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch tickets' });
    }
});

// GET /api/tickets/stats - analytics
router.get('/stats', authenticate, authorize('agent', 'admin'), async (req, res) => {
    try {
        const statusCounts = await Ticket.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);
        const priorityCounts = await Ticket.aggregate([
            { $group: { _id: '$priority', count: { $sum: 1 } } }
        ]);
        const categoryCounts = await Ticket.aggregate([
            { $group: { _id: '$category', count: { $sum: 1 } } }
        ]);

        // Average resolution time in hours
        const resolved = await Ticket.find({ status: { $in: ['resolved', 'closed'] }, resolvedAt: { $ne: null } });
        let avgResolution = 0;
        if (resolved.length > 0) {
            const totalMs = resolved.reduce((sum, t) => sum + (t.resolvedAt - t.createdAt), 0);
            avgResolution = Math.round(totalMs / resolved.length / 3600000);
        }

        // Daily volume for last 7 days
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const daily = await Ticket.aggregate([
            { $match: { createdAt: { $gte: sevenDaysAgo } } },
            { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
            { $sort: { '_id': 1 } },
        ]);

        res.json({
            total: await Ticket.countDocuments(),
            statusCounts: Object.fromEntries(statusCounts.map(s => [s._id, s.count])),
            priorityCounts: Object.fromEntries(priorityCounts.map(s => [s._id, s.count])),
            categoryCounts: Object.fromEntries(categoryCounts.map(s => [s._id, s.count])),
            avgResolutionHours: avgResolution,
            daily,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to compute stats' });
    }
});

// GET /api/tickets/:id - single ticket
router.get('/:id', authenticate, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id);
        if (!ticket) return res.status(404).json({ error: 'Ticket not found' });
        if (req.user.role === 'customer' && ticket.customerId !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
        res.json(ticket);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch ticket' });
    }
});

// PUT /api/tickets/:id - update ticket (status, assignment, priority)
router.put('/:id', authenticate, authorize('agent', 'admin'), async (req, res) => {
    try {
        const { status, assignedAgentId, assignedAgentName, priority, category } = req.body;
        const update = {};
        if (status) update.status = status;
        if (priority) update.priority = priority;
        if (category) update.category = category;
        if (assignedAgentId !== undefined) { update.assignedAgentId = assignedAgentId; update.assignedAgentName = assignedAgentName || ''; }
        if (status === 'resolved') update.resolvedAt = new Date();
        if (status === 'closed') update.closedAt = new Date();

        const ticket = await Ticket.findByIdAndUpdate(req.params.id, update, { new: true });
        if (!ticket) return res.status(404).json({ error: 'Ticket not found' });

        publishEvent('ticket.updated', { ticketId: ticket._id, customerId: ticket.customerId, status: ticket.status, updatedBy: req.user.id });
        res.json(ticket);
    } catch (err) {
        res.status(500).json({ error: 'Failed to update ticket' });
    }
});

// DELETE /api/tickets/:id (admin only)
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        await Ticket.findByIdAndDelete(req.params.id);
        res.json({ message: 'Ticket deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete ticket' });
    }
});

module.exports = router;
