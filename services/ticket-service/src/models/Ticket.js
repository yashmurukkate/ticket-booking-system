const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
    subject: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: { type: String, enum: ['Technical', 'Billing', 'General', 'Sales', 'Other'], default: 'General' },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['open', 'in-progress', 'resolved', 'closed'], default: 'open' },
    customerId: { type: String, required: true },
    customerName: { type: String, default: '' },
    customerEmail: { type: String, default: '' },
    assignedAgentId: { type: String, default: null },
    assignedAgentName: { type: String, default: '' },
    attachments: [{ filename: String, url: String, mimetype: String }],
    resolvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
}, { timestamps: true });

// Text search index
ticketSchema.index({ subject: 'text', description: 'text', customerName: 'text' });
ticketSchema.index({ status: 1, customerId: 1, assignedAgentId: 1, createdAt: -1 });

module.exports = mongoose.model('Ticket', ticketSchema);
