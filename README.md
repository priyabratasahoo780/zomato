# Zomato Microservices Platform

A food discovery and order management backend built using a **Node.js / Express** microservices architecture. It combines an **API Gateway**, **polyglot persistence** (**PostgreSQL** + **MongoDB**), **JWT authentication**, and **event-driven messaging via RabbitMQ**.

---

## Architecture Overview

```mermaid
flowchart LR
    Client["Client / Frontend"] --> Gateway["API Gateway (:4000)"]
    Gateway -->|"/api/auth, /api/orders"| UOS["User & Order Service (:5001)"]
    Gateway -->|"/api/restaurants"| RS["Restaurant Service (:5002)"]

    UOS --> PG[("PostgreSQL\nusers & orders")]
    RS --> Mongo[("MongoDB\nrestaurants & foods")]

    UOS -->|"Publishes order.created / order.cancelled"| RMQ["RabbitMQ"]
    RMQ -->|"order_events queue"| RS
    RMQ -->|"order_exchange -> notification_events"| NS["Notification Service (:5003)"]
```

---

## Services & Features

### 1. API Gateway (`api-gateway` — Port `4000`)
- **Single Entry Point**: Centralizes client traffic and routes requests to downstream microservices using `http-proxy-middleware`.
- **Route Proxying**:
  - `/api/auth/*` $\rightarrow$ User & Order Service (`http://localhost:5001`)
  - `/api/orders/*` $\rightarrow$ User & Order Service (`http://localhost:5001`)
  - `/api/restaurants/*` $\rightarrow$ Restaurant Service (`http://localhost:5002`)
- **CORS Enabled & Health Monitoring**: Exposes `GET /health` for gateway status checks.

### 2. User & Order Service (`services/user-order-service` — Port `5001`)
- **User Registration & Login**:
  - Secure password hashing with `bcryptjs`.
  - Stateless authentication using **JWT** (`jsonwebtoken`, 1-day token expiry).
  - Protected order routes via `Bearer <token>` middleware.
- **Order Management**:
  - Place orders with `restaurantId`, line `items` (stored as `JSONB`), `totalAmount`, and `deliveryAddress`.
  - View all personal orders (`GET /api/orders`) sorted newest-first or fetch a single order by ID (`GET /api/orders/:id`).
  - Cancel orders (`PATCH /api/orders/:id/cancel`) while in `PLACED` status (transitions status to `CANCELLED`).
- **PostgreSQL Auto-Setup**: Automatically creates `users` and `orders` tables on startup if they do not exist.
- **Event Publishing**: Publishes persistent `order.created` and `order.cancelled` events to RabbitMQ (`order_events` queue) with automatic connection recovery.

### 3. Restaurant Service (`services/restaurant-service` — Port `5002`)
- **Restaurant Management**:
  - Create restaurants (`name`, `address`), list all restaurants, and fetch restaurant details by ID.
- **Menu / Food Management**:
  - Add food items (`name`, `price`) linked to a specific restaurant.
  - Retrieve a restaurant's menu sorted by newest items first.
- **MongoDB Persistence**: Uses `mongoose` schemas (`Restaurant` and `Food`) with automatic timestamps.
- **Order Event Listener**: Consumes order events from RabbitMQ (`order_events` queue) with automatic reconnect handling.

### 4. Notification Service (`services/notification-service` — Port `5003`)
- **Event-Driven Notifications**: Connects to RabbitMQ (`order_exchange` fanout exchange bound to durable `notification_events` queue with `prefetch(1)`).
- **Order Lifecycle Alerts**: Processes `order.created` (Order Confirmed with order ID, user ID, restaurant ID, and total amount) and `order.cancelled` (Order Cancelled) events.
- **Health & Status Endpoints**: Provides `GET /health` and `GET /api/notifications`.

---

## API Endpoints Reference

All client requests (except direct service health checks or `notification-service`) can go through the **API Gateway** at `http://localhost:4000`:

| Method | Endpoint | Auth Required | Service | Description |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/health` | No | API Gateway / All | Service health check |
| `POST` | `/api/auth/register` | No | User & Order | Register a new user (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | No | User & Order | Authenticate user and receive JWT |
| `POST` | `/api/orders` | Yes | User & Order | Place a new food order |
| `GET` | `/api/orders` | Yes | User & Order | List orders for the authenticated user |
| `GET` | `/api/orders/:id` | Yes | User & Order | Get details for a specific order |
| `PATCH` | `/api/orders/:id/cancel` | Yes | User & Order | Cancel a `PLACED` order |
| `POST` | `/api/restaurants` | No | Restaurant | Register a new restaurant (`name`, `address`) |
| `GET` | `/api/restaurants` | No | Restaurant | List all restaurants |
| `GET` | `/api/restaurants/:id` | No | Restaurant | Get a single restaurant by ID |
| `POST` | `/api/restaurants/:restaurantId/foods` | No | Restaurant | Add a food item (`name`, `price`) to a restaurant |
| `GET` | `/api/restaurants/:restaurantId/foods` | No | Restaurant | Get all food items for a restaurant |
| `GET` | `/api/notifications` | No | Notification | Check notification service status (port `5003`) |

---

## How It Helps Students, Employees, and Families

### For Students
- **Everyday Convenience**: Helps hostelers and college students quickly browse nearby restaurants, check transparent menu prices, and order affordable meals directly to their hostel or PG address during late-night study sessions or busy exam weeks.
- **Flexibility to Cancel**: If plans change last minute (e.g., friends decide to eat out), orders in `PLACED` state can be cancelled immediately.
- **Real-World Learning Architecture**: For computer science / software engineering students, this codebase demonstrates a practical microservices setup using an API Gateway, SQL (PostgreSQL) + NoSQL (MongoDB) polyglot databases, JWT authentication, and asynchronous RabbitMQ event handling.

### For Employees & Working Professionals
- **Time-Saving During Workdays**: Eliminates the need to step out during tight sprint deadlines, back-to-back meetings, or late office hours—orders can be placed in seconds to an office or home `deliveryAddress`.
- **Easy Order Tracking & History**: Authenticated order history (`GET /api/orders`) makes it simple to review past orders, total amounts, and order statuses for quick expense tracking or reordering.
- **Instant Confirmation**: Asynchronous order confirmation notifications keep busy professionals informed without blocking the ordering flow.

### For Families
- **Shared Meal Planning**: Families can browse restaurant menus and item prices together before placing multi-item group orders (`items` array) in a single checkout.
- **Doorstep Delivery Support**: Custom `deliveryAddress` per order makes it easy to send meals to parents, kids, or relatives at different locations.
- **Peace of Mind & Control**: Instant order confirmation/cancellation events and clear order status (`PLACED` / `CANCELLED`) give households reliable control over family meal orders.

---

## Tech Stack

- **Runtime & Framework**: Node.js, Express 5
- **API Gateway**: `http-proxy-middleware`
- **Databases**: PostgreSQL (`pg`), MongoDB (`mongoose`)
- **Message Broker**: RabbitMQ (`amqplib`)
- **Security**: `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended)
- **PostgreSQL** (for `user-order-service`)
- **MongoDB** (for `restaurant-service`)
- **RabbitMQ** (local or CloudAMQP instance)

### Installation & Running

Install dependencies and configure `.env` in each service folder:

1. **User & Order Service** (`services/user-order-service`):
   ```bash
   cd services/user-order-service
   npm install
   npm start
   ```
   Required `.env` variables: `PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `JWT_SECRET`, `RABBITMQ_URL`.

2. **Restaurant Service** (`services/restaurant-service`):
   ```bash
   cd services/restaurant-service
   npm install
   npm start
   ```
   Required `.env` variables: `PORT`, `MONGO_URI`, `RABBITMQ_URL`.

3. **Notification Service** (`services/notification-service`):
   ```bash
   cd services/notification-service
   npm install
   npm start
   ```
   Required `.env` variables: `PORT`, `RABBITMQ_URL`.

4. **API Gateway** (`api-gateway`):
   ```bash
   cd api-gateway
   npm install
   npm start
   ```
   Required `.env` variables: `PORT`, `USER_ORDER_SERVICE_URL`, `RESTAURANT_SERVICE_URL`.
