# SupportDesk — Customer Support Ticketing System

A production-ready, full-stack Customer Support Ticketing System built on a **microservices architecture**.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Browser (React + Vite)                       │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP
┌──────────────────────────▼──────────────────────────────────────┐
│                     API Gateway (:4000)                          │
│         JWT validation · Rate limiting · Proxy routing          │
└──────┬───────────────────┬────────────────────────┬────────────┘
       │                   │                        │
┌──────▼──────┐   ┌────────▼────────┐   ┌──────────▼────────────┐
│ User Service│   │ Ticket Service  │   │ Notification Service   │
│   (:4001)   │   │    (:4002)      │   │       (:4003)          │
│  userdb     │   │   ticketdb      │   │  notificationdb        │
└─────────────┘   └────────┬────────┘   └──────────▲────────────┘
                           │ publishes               │ consumes
                    ┌──────▼──────────────────────────┐
                    │        RabbitMQ (:5672)          │
                    │   Exchange: support_events       │
                    └──────────────────────────────────┘
                                   │
                    ┌──────────────▼──────────────────┐
                    │        MongoDB (:27017)          │
                    │  userdb / ticketdb / notifdb     │
                    └──────────────────────────────────┘
```

---

## 📦 Tech Stack

| Layer           | Technology                        |
|-----------------|-----------------------------------|
| Frontend        | React 18 + Vite + Tailwind CSS    |
| API Gateway     | Node.js + Express                 |
| Microservices   | Node.js + Express (×3)            |
| Database        | MongoDB (separate DB per service) |
| Message Queue   | RabbitMQ (topic exchange)         |
| Auth            | JWT (RS256 + bcrypt)              |
| Charts          | Recharts                          |
| Containerization| Docker + Docker Compose           |

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- MongoDB running locally (default: `localhost:27017`)
- RabbitMQ running locally (default: `localhost:5672`) - *Optional for basic dev*

### 1. Clone & Install
```bash
git clone <repo-url>
cd customer-support-ticket
npm run setup
```

### 2. Seed Database
```bash
npm run seed
```

### 3. Start Application
```bash
npm run dev
```

Frontend → http://localhost:3000  
API Gateway → http://localhost:4000

---

## 🐳 Docker Deployment

1. Make sure Docker Desktop is running.
2. Run `docker-compose up --build -d`
3. Seed the database inside the containers:
```bash
docker exec -it user-service node src/seed.js
docker exec -it ticket-service node src/seed.js
```
4. Access the app at http://localhost:3000

---

## 📋 API Reference

### Auth
| Method | Endpoint                        | Auth | Description      |
|--------|---------------------------------|------|------------------|
| POST   | /api/users/auth/register        | No   | Register user    |
| POST   | /api/users/auth/login           | No   | Login + JWT      |

### Users
| Method | Endpoint                        | Auth  | Description      |
|--------|---------------------------------|-------|------------------|
| GET    | /api/users/profile              | Any   | Own profile      |
| PUT    | /api/users/profile              | Any   | Update profile   |
| GET    | /api/users                      | Admin | List all users   |
| GET    | /api/users/agents               | Agent+| List agents      |
| PUT    | /api/users/:id                  | Admin | Update role/status|
| DELETE | /api/users/:id                  | Admin | Delete user      |

### Tickets
| Method | Endpoint                        | Auth     | Description           |
|--------|---------------------------------|----------|-----------------------|
| POST   | /api/tickets                    | Customer+| Create ticket         |
| GET    | /api/tickets                    | Any      | List (role-filtered)  |
| GET    | /api/tickets/stats              | Agent+   | Analytics stats       |
| GET    | /api/tickets/:id                | Any      | Get ticket detail     |
| PUT    | /api/tickets/:id                | Agent+   | Update ticket         |
| DELETE | /api/tickets/:id                | Admin    | Delete ticket         |
| GET    | /api/tickets/:id/comments       | Any      | List comments         |
| POST   | /api/tickets/:id/comments       | Any      | Add comment           |

### Notifications
| Method | Endpoint                        | Auth | Description        |
|--------|---------------------------------|------|--------------------|
| GET    | /api/notifications              | Any  | List notifications |
| PUT    | /api/notifications/:id/read     | Any  | Mark one read      |
| PUT    | /api/notifications/read-all     | Any  | Mark all read      |

---

## 📁 Project Structure

```
customer-support-ticket/
├── api-gateway/
│   ├── src/server.js
│   ├── Dockerfile
│   └── package.json
├── services/
│   ├── user-service/
│   │   ├── src/
│   │   │   ├── models/User.js
│   │   │   ├── routes/auth.routes.js
│   │   │   ├── routes/user.routes.js
│   │   │   ├── middleware/auth.middleware.js
│   │   │   ├── seed.js
│   │   │   └── server.js
│   │   └── Dockerfile
│   ├── ticket-service/
│   │   ├── src/
│   │   │   ├── models/Ticket.js
│   │   │   ├── models/Comment.js
│   │   │   ├── routes/ticket.routes.js
│   │   │   ├── routes/comment.routes.js
│   │   │   ├── middleware/auth.middleware.js
│   │   │   ├── utils/rabbitmq.js
│   │   │   ├── seed.js
│   │   │   └── server.js
│   │   └── Dockerfile
│   └── notification-service/
│       ├── src/
│       │   ├── models/Notification.js
│       │   ├── routes/notification.routes.js
│       │   ├── middleware/auth.middleware.js
│       │   ├── utils/consumer.js
│       │   └── server.js
│       └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/index.js
│   │   ├── context/AuthContext.jsx
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── Badges.jsx
│   │   ├── pages/
│   │   │   ├── auth/LoginPage.jsx
│   │   │   ├── auth/RegisterPage.jsx
│   │   │   ├── customer/Dashboard.jsx
│   │   │   ├── customer/MyTickets.jsx
│   │   │   ├── customer/CreateTicket.jsx
│   │   │   ├── agent/Dashboard.jsx
│   │   │   ├── agent/AllTickets.jsx
│   │   │   ├── admin/Dashboard.jsx
│   │   │   ├── admin/Users.jsx
│   │   │   └── TicketDetail.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.js
└── docker-compose.yml
```

---

## 🔔 Event Flow (RabbitMQ)

```
Ticket Service  ──publish──► Exchange: support_events
                              Routing keys:
                              • ticket.created
                              • ticket.updated
                              • ticket.commented
                                     │
                                     ▼
Notification Service ──consume──► Creates in-app Notification records
```

---

## 🐳 Useful Docker Commands

```bash
# View all running containers
docker-compose ps

# View service logs
docker-compose logs -f ticket-service

# Restart a single service
docker-compose restart user-service

# Stop everything
docker-compose down

# Stop and remove volumes
docker-compose down -v

# RabbitMQ Management UI
open http://localhost:15672  # guest / guest
```
