let channel = null;
let connection = null;

const EXCHANGE = 'support_events';

async function connectRabbitMQ() {
    const amqplib = require('amqplib');
    const url = process.env.RABBITMQ_URL || 'amqp://localhost:5672';

    let retries = 3;
    while (retries > 0) {
        try {
            connection = await amqplib.connect(url);
            channel = await connection.createChannel();
            await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
            console.log('✅ RabbitMQ connected (ticket-service)');
            return;
        } catch (err) {
            retries--;
            console.log(`RabbitMQ not ready. Retries left: ${retries}. Retrying in 3s...`);
            await new Promise(res => setTimeout(res, 3000));
        }
    }
    console.warn('⚠️  RabbitMQ unavailable — ticket events will be skipped');

}

function publishEvent(routingKey, payload) {
    if (!channel) return;
    try {
        channel.publish(EXCHANGE, routingKey, Buffer.from(JSON.stringify(payload)), { persistent: true });
    } catch (err) {
        console.error('Failed to publish event:', err.message);
    }
}

module.exports = { connectRabbitMQ, publishEvent };
