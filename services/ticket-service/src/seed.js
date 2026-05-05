require('dotenv').config();
const mongoose = require('mongoose');
const Ticket = require('./models/Ticket');
const Comment = require('./models/Comment');

const TICKET_DB = process.env.MONGODB_URI || 'mongodb://localhost:27017/ticketdb';
// Derive user DB URI from ticket DB URI (same host, different db name)
const USER_DB = TICKET_DB.replace(/\/ticketdb/, '/userdb');

const sampleTickets = [
    { subject: 'Unable to login to my account', description: 'I keep getting an invalid credentials error even though my password is correct.', category: 'Technical', priority: 'high', status: 'open', customerIdx: 0, agentIdx: null },
    { subject: 'Billing charge discrepancy', description: 'My invoice shows a double charge for last month subscription.', category: 'Billing', priority: 'high', status: 'in-progress', customerIdx: 1, agentIdx: 1 },
    { subject: 'Feature request: Dark mode', description: 'It would be great to have a dark mode option in the dashboard.', category: 'General', priority: 'low', status: 'open', customerIdx: 2, agentIdx: null },
    { subject: 'App crashes on mobile browser', description: 'The application crashes whenever I try to upload an attachment on Safari iOS.', category: 'Technical', priority: 'medium', status: 'in-progress', customerIdx: 0, agentIdx: 0 },
    { subject: 'How to export data to CSV?', description: 'I need to export my report data but cannot find the option.', category: 'General', priority: 'low', status: 'resolved', customerIdx: 1, agentIdx: 0 },
    { subject: 'Password reset email not received', description: 'I requested a password reset but the email never arrived. Checked spam too.', category: 'Technical', priority: 'high', status: 'open', customerIdx: 2, agentIdx: null },
    { subject: 'Wrong plan after upgrade', description: 'I upgraded to PRO last week but the account still shows FREE tier.', category: 'Billing', priority: 'high', status: 'in-progress', customerIdx: 0, agentIdx: 1 },
    { subject: 'Integration with Slack not working', description: 'The Slack webhook integration stopped sending notifications since last Tuesday.', category: 'Technical', priority: 'medium', status: 'open', customerIdx: 1, agentIdx: null },
    { subject: 'Request for dedicated support', description: 'We are an enterprise client and would like dedicated support hours.', category: 'Sales', priority: 'medium', status: 'closed', customerIdx: 2, agentIdx: 0 },
    { subject: 'API rate limit exceeded frequently', description: 'Our integration keeps hitting the rate limit even with exponential backoff.', category: 'Technical', priority: 'medium', status: 'resolved', customerIdx: 0, agentIdx: 0 },
];

async function seed() {
    // 1. Connect to user DB to fetch real user IDs
    const userConn = await mongoose.createConnection(USER_DB).asPromise();
    const UserSchema = new mongoose.Schema({ name: String, email: String, role: String }, { strict: false });
    const User = userConn.model('User', UserSchema);

    const allUsers = await User.find({}).lean();
    const customers = allUsers.filter(u => u.role === 'customer');
    const agents = allUsers.filter(u => u.role === 'agent');

    if (customers.length === 0) {
        console.error('No customers found in userdb. Run user-service seed first:');
        console.error('  cd services/user-service && node src/seed.js');
        process.exit(1);
    }

    console.log(`Found ${customers.length} customers, ${agents.length} agents in userdb`);
    await userConn.close();

    // 2. Connect to ticket DB and seed
    await mongoose.connect(TICKET_DB);
    console.log('Connected to MongoDB (ticketdb)');
    await Ticket.deleteMany({});
    await Comment.deleteMany({});

    const now = new Date();
    for (let i = 0; i < sampleTickets.length; i++) {
        const t = sampleTickets[i];
        const customer = customers[t.customerIdx % customers.length];
        const agent = t.agentIdx !== null ? agents[t.agentIdx % agents.length] : null;
        const createdAt = new Date(now - (sampleTickets.length - i) * 24 * 60 * 60 * 1000);

        const ticket = await Ticket.create({
            subject: t.subject,
            description: t.description,
            category: t.category,
            priority: t.priority,
            status: t.status,
            customerId: String(customer._id),
            customerName: customer.name,
            customerEmail: customer.email,
            assignedAgentId: agent ? String(agent._id) : null,
            assignedAgentName: agent ? agent.name : '',
            resolvedAt: t.status === 'resolved' ? new Date(createdAt.getTime() + 3 * 3600000) : null,
            closedAt: t.status === 'closed' ? new Date(createdAt.getTime() + 5 * 3600000) : null,
            createdAt,
            updatedAt: createdAt,
        });

        // Add sample comments for in-progress and resolved tickets
        if (['in-progress', 'resolved'].includes(t.status)) {
            await Comment.create({
                ticketId: ticket._id,
                authorId: String(customer._id),
                authorName: customer.name,
                authorRole: 'customer',
                content: 'Hi, I am still experiencing this issue. Can someone help?',
                createdAt: new Date(createdAt.getTime() + 1 * 3600000),
            });
            if (agent) {
                await Comment.create({
                    ticketId: ticket._id,
                    authorId: String(agent._id),
                    authorName: agent.name,
                    authorRole: 'agent',
                    content: 'Thank you for reaching out. We are looking into this and will update you shortly.',
                    createdAt: new Date(createdAt.getTime() + 2 * 3600000),
                });
            }
        }
    }

    console.log(`Seeded ${sampleTickets.length} tickets with comments`);
    await mongoose.disconnect();
    process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
