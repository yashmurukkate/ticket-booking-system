require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const app = express();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

// Load routes — wrapped in try/catch so we can see the real error
let ticketRoutes, commentRoutes, rabbitmq;
try {
    ticketRoutes = require('./routes/ticket.routes');
} catch (err) {
    console.error('ERROR loading ticket.routes.js:', err.message);
    console.error(err.stack);
    process.exit(1);
}
try {
    commentRoutes = require('./routes/comment.routes');
} catch (err) {
    console.error('ERROR loading comment.routes.js:', err.message);
    console.error(err.stack);
    process.exit(1);
}
try {
    rabbitmq = require('./utils/rabbitmq');
} catch (err) {
    console.error('ERROR loading rabbitmq.js:', err.message);
    console.error(err.stack);
    process.exit(1);
}

app.use('/api/tickets', ticketRoutes);
app.use('/api/tickets', commentRoutes);

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'ticket-service' }));

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 4002;
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ticketdb';

mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('MongoDB connected (ticket-service)');
        app.listen(PORT, () => console.log(`Ticket Service running on port ${PORT}`));

        // RabbitMQ in background — never blocks startup
        rabbitmq.connectRabbitMQ().catch(err => {
            console.warn('RabbitMQ unavailable (ticket events disabled):', err.message);
        });
    })
    .catch(err => {
        console.error('MongoDB connection failed (ticket-service):', err.message);
        process.exit(1);
    });
