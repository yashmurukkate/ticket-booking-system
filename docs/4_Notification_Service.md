# Notification Service

**Port:** 4003
**Database:** MongoDB (`notificationdb`)
**Key Technologies:** Express, Mongoose, amqplib

## Core Responsibilities
This service is responsible for keeping users informed about system events. It mostly operates in the background, listening for events published by other services.

## 1. The RabbitMQ Consumer (`utils/consumer.js`)
This is the heart of the Notification Service.
- On startup, it connects to RabbitMQ and binds a queue to the `support_events` exchange.
- It constantly listens for incoming messages.
- **Event Handling**:
  - If it receives a `ticket.created` event, it generates a notification in the database for admins/agents saying "New ticket created".
  - If it receives a `ticket.commented` event, it checks who made the comment. If an agent commented, it notifies the customer. If the customer commented, it notifies the assigned agent.

## 2. API Routes
The frontend polls this service to display the notification bell icon.
- **`GET /`**: Fetches all notifications for the currently logged-in user (filtered by `userId`), sorted by newest first.
- **`PUT /:id/read`**: Updates a specific notification's `isRead` boolean to true when the user clicks on it.
- **`PUT /read-all`**: Marks all notifications for that user as read in a single batch operation.
