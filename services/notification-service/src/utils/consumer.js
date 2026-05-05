const Notification = require('../models/Notification');

const EXCHANGE = 'support_events';
const QUEUE = 'notification_service_queue';
const BINDING_KEYS = ['ticket.created', 'ticket.updated', 'ticket.commented'];

async function startConsumer() {
    const amqplib = require('amqplib');
    const url = process.env.RABBITMQ_URL || 'amqp://localhost:5672';

    let retries = 3;
    const retryDelay = 3000; // 3 s between attempts
    while (retries > 0) {
        try {
            const connection = await amqplib.connect(url);
            const channel = await connection.createChannel();

            await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
            const q = await channel.assertQueue(QUEUE, { durable: true });

            for (const key of BINDING_KEYS) {
                await channel.bindQueue(q.queue, EXCHANGE, key);
            }

            console.log('RabbitMQ consumer ready (notification-service)');

            channel.consume(q.queue, async (msg) => {
                if (!msg) return;
                try {
                    const event = JSON.parse(msg.content.toString());
                    const routingKey = msg.fields.routingKey;

                    await handleEvent(routingKey, event);
                    channel.ack(msg);
                } catch (err) {
                    console.error('Error processing message:', err.message);
                    channel.nack(msg, false, false); // dead-letter
                }
            });

            return;
        } catch (err) {
            retries--;
            console.log(`RabbitMQ not ready (notification-service). Retries left: ${retries}. Retrying in 3s...`);
            await new Promise(res => setTimeout(res, retryDelay));
        }
    }
    console.warn('RabbitMQ unavailable — notifications disabled');
}

async function handleEvent(routingKey, event) {
    const { ticketId, customerId, status, commentAuthorRole, subject } = event;

    if (routingKey === 'ticket.created') {
        await Notification.create({
            userId: customerId,
            title: 'Ticket Created',
            message: `Your support ticket "${subject || ticketId}" has been submitted successfully.`,
            type: 'ticket_created',
            metadata: { ticketId },
        });
    }

    if (routingKey === 'ticket.updated') {
        await Notification.create({
            userId: customerId,
            title: 'Ticket Status Updated',
            message: `Your ticket status has been updated to "${status}".`,
            type: 'ticket_updated',
            metadata: { ticketId, status },
        });
    }

    if (routingKey === 'ticket.commented' && commentAuthorRole !== 'customer') {
        await Notification.create({
            userId: customerId,
            title: 'New Reply on Your Ticket',
            message: `A support agent replied to your ticket.`,
            type: 'ticket_commented',
            metadata: { ticketId },
        });
    }
}

module.exports = { startConsumer };
