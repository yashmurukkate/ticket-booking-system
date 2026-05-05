require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Load routes — wrapped in try/catch so we can see the real error
let notificationRoutes, consumer;
try {
    notificationRoutes = require('./routes/notification.routes');
} catch (err) {
    console.error('ERROR loading notification.routes.js:', err.message);
    console.error(err.stack);
    process.exit(1);
}
try {
    consumer = require('./utils/consumer');
} catch (err) {
    console.error('ERROR loading consumer.js:', err.message);
    console.error(err.stack);
    process.exit(1);
}

app.use('/api/notifications', notificationRoutes);
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'notification-service' }));

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 4003;
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/notificationdb';

mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('MongoDB connected (notification-service)');
        app.listen(PORT, () => console.log(`Notification Service running on port ${PORT}`));

        // RabbitMQ consumer in background — never blocks startup
        consumer.startConsumer().catch(err => {
            console.warn('RabbitMQ unavailable (notifications from events disabled):', err.message);
        });
    })
    .catch(err => {
        console.error('MongoDB connection failed (notification-service):', err.message);
        process.exit(1);
    });
