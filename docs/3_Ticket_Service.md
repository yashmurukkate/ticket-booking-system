# Ticket Service

**Port:** 4002
**Database:** MongoDB (`ticketdb`)
**Key Technologies:** Express, Mongoose, Multer (file uploads), amqplib (RabbitMQ client)

## Core Responsibilities
This is the core business logic service. It manages the lifecycle of a support ticket (creation, assignment, status updates) and ticket comments/replies.

## 1. Database Models
- **`Ticket.js`**: Stores ticket metadata (`subject`, `description`, `status`, `priority`). Notice how it stores `customerId` and `customerName` directly on the ticket. This is a common NoSQL pattern called **Denormalization**—we store a copy of the user's name so we don't have to query the User Service every time we want to display a ticket.
- **`Comment.js`**: Stores replies to tickets. Linked to the ticket via `ticketId`.

## 2. File Uploads (`ticket.routes.js` & Multer)
When a user submits a ticket with an image or PDF, it's sent as `multipart/form-data`.
- **Multer Middleware**: We use `multer` to intercept the incoming request, extract the binary file data, and save it to the local `uploads/` directory on the server.
- **File URLs**: The database only saves the file's metadata and its relative URL path (e.g., `/uploads/image.png`), which the frontend then uses to display the attachment.

## 3. Publishing to RabbitMQ (`utils/rabbitmq.js`)
To decouple services, the Ticket Service doesn't talk directly to the Notification Service.
- When a ticket is created or updated, we call `publishEvent(routingKey, data)`.
- **amqplib**: Connects to the RabbitMQ server. If the server isn't ready during startup, it retries in the background so the Ticket Service doesn't crash.
- It pushes a message to the `support_events` exchange with routing keys like `ticket.created` or `ticket.updated`.
