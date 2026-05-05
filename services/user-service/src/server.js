require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Routes
app.use('/api/users/auth', authRoutes);
app.use('/api/users', userRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'user-service' }));

// Global error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 4001;

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/userdb')
    .then(() => {
        console.log('MongoDB connected (user-service)');
        app.listen(PORT, () => console.log(`User Service running on port ${PORT}`));
    })
    .catch(err => { console.error('DB connection failed:', err); process.exit(1); });
