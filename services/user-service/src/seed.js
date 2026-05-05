require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/userdb';

const users = [
    { name: 'Super Admin', email: 'admin@support.com', password: 'Admin@123', role: 'admin' },
    { name: 'Agent Alice', email: 'alice@support.com', password: 'Agent@123', role: 'agent', department: 'Technical' },
    { name: 'Agent Bob', email: 'bob@support.com', password: 'Agent@123', role: 'agent', department: 'Billing' },
    { name: 'Customer John', email: 'john@example.com', password: 'Customer@123', role: 'customer' },
    { name: 'Customer Sarah', email: 'sarah@example.com', password: 'Customer@123', role: 'customer' },
    { name: 'Customer Mike', email: 'mike@example.com', password: 'Customer@123', role: 'customer' },
];

async function seed() {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
    await User.deleteMany({});

    // Use User.create() one at a time so the pre-save hook runs
    // (insertMany skips Mongoose middleware, so passwords wouldn't be hashed)
    for (const u of users) {
        await User.create(u);
    }

    console.log(`Seeded ${users.length} users`);
    console.log('\nCredentials:');
    users.forEach(u => console.log(`  [${u.role.padEnd(8)}] ${u.email.padEnd(28)} / ${u.password}`));
    await mongoose.disconnect();
    process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
