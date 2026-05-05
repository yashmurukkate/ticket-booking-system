const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true },
    authorId: { type: String, required: true },
    authorName: { type: String, default: 'Unknown' },
    authorRole: { type: String, enum: ['customer', 'agent', 'admin'], required: true },
    content: { type: String, required: true },
    attachments: [{ filename: String, url: String }],
}, { timestamps: true });

commentSchema.index({ ticketId: 1, createdAt: 1 });

module.exports = mongoose.model('Comment', commentSchema);
