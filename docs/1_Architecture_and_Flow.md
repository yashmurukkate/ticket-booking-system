# System Architecture & Core Flows

This document provides a high-level overview of how the Customer Support Ticketing System works end-to-end. It is crucial to understand these concepts for your evaluation.

## 1. Microservices Architecture
The application is built using a **Microservices Architecture**. Instead of one giant application (a monolith), the backend is split into three smaller, independent services:
1. **User Service**: Handles authentication, user registration, and role management.
2. **Ticket Service**: Handles everything related to tickets and comments.
3. **Notification Service**: Handles alerting users when something happens to their tickets.

**Why Microservices?**
- **Scalability**: If the ticketing system gets heavy traffic, we can scale just the Ticket Service without scaling the User Service.
- **Fault Tolerance**: If the Notification Service crashes, users can still log in and create tickets.
- **Separation of Concerns**: Each service has its own dedicated MongoDB database (`userdb`, `ticketdb`, `notificationdb`). They do not share databases, which prevents data coupling.

## 2. API Gateway (The Bouncer)
Since we have multiple backend services running on different ports (4001, 4002, 4003), the frontend doesn't talk to them directly. Instead, it talks to the **API Gateway** running on port 4000.

**Gateway Responsibilities:**
- **Routing**: It takes requests like `/api/tickets` and forwards them to `http://localhost:4002`.
- **Security**: It checks for valid JSON Web Tokens (JWT). If the token is valid, it decodes it and attaches custom headers (like `x-user-id`, `x-user-role`, `x-user-name`) before forwarding the request to the specific service.

## 3. Asynchronous Communication (RabbitMQ)
While the frontend talks to the backend *synchronously* via HTTP, the microservices talk to each other *asynchronously* via **RabbitMQ** (a Message Broker).

**The Event-Driven Flow:**
1. A customer creates a ticket in the **Ticket Service**.
2. The Ticket Service saves the ticket to `ticketdb` and immediately sends an HTTP 201 response back to the user so they don't have to wait.
3. *Behind the scenes*, the Ticket Service publishes a message (`ticket.created`) to the RabbitMQ exchange.
4. The **Notification Service**, which is constantly listening to RabbitMQ, picks up this message and generates an in-app notification for the admins/agents.

## 4. Authentication Flow (End-to-End)
1. **Login**: User submits credentials to `/api/users/auth/login`.
2. **Verification**: User Service compares the hashed password using `bcrypt`.
3. **Token Creation**: User Service generates a JWT containing the user's `id`, `role`, `email`, and `name`.
4. **Storage**: The Frontend receives the JWT and stores it in `localStorage`.
5. **Subsequent Requests**: The Frontend attaches the JWT to the `Authorization: Bearer <token>` header for all future requests.
6. **Validation**: The API Gateway intercepts the request, verifies the JWT secret, extracts the user details, and proxies the request to the appropriate microservice.
