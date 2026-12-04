# Zomato Microservices Platform

<p align="center">
  <img src="./frontend/public/delivery-art.jpg" alt="Zomato Microservices Delivery Art" width="420" />
</p>

A full-stack food discovery and order management platform built with a **React + Vite** frontend and a **Node.js / Express** microservices backend. It features an **API Gateway**, **polyglot persistence** (**PostgreSQL** + **MongoDB**), **JWT authentication**, and **event-driven messaging via RabbitMQ**.

---

## Live Deployments

| Component | Platform | Live URL |
| :--- | :--- | :--- |
| **React Frontend** | Vercel | https://zomatoa.vercel.app/ |
| **API Gateway** | Render | https://zomato-api-gateway-i620.onrender.com |
| **User & Order Service** | Render | https://zomato-user-order-service-3v3z.onrender.com |
| **Restaurant Service** | Render | https://zomato-restaurant-service-yciu.onrender.com |
| **Notification Service** | Render | https://zomato-notification-service.onrender.com |

> **Note:** Render free-tier services sleep after inactivity; the first request may take 30–50 seconds to wake up.

---

## Architecture & Workflow Diagrams

### 1. System Architecture
```text
+-----------------------------------+
|   React + Vite Frontend (Vercel)  |
|   https://zomatoa.vercel.app/     |
+-----------------+-----------------+
                  |  HTTPS + Bearer JWT
                  v
+-----------------------------------+
|      API Gateway (Port 4000)      |
|  zomato-api-gateway-i620.onrender |
+---+-------------+-------------+---+
    |             |             |
    | /api/auth   | /api/       | /api/
    | /api/orders | restaurants | notifications
    v             v             v
+--------+   +----------+   +--------------+
| User & |   |Restaurant|   | Notification |
| Order  |   | Service  |   |   Service    |
| (:5001)|   | (:5002)  |   |   (:5003)    |
+---+----+   +----+-----+   +------+-------+
    |             |                ^
    v             v                |
[PostgreSQL]  [MongoDB Atlas]      |
(users,       (restaurants,        |
 orders)       foods)              |
    |                              |
    |  Publish order.created /     |  Consume
    |  order.cancelled             |  notification_events
    v                              |
+----------------------------------+
|   RabbitMQ (order_exchange - fanout)   |
+-------------------+--------------------+
                    |  Consume order_events
                    +-------------------------> [Restaurant Service]
```

### 2. Order Placement & Notification Workflow
```text
Customer (React UI)        API Gateway       User-Order Service      PostgreSQL       RabbitMQ (Fanout)     Restaurant & Notification
        |                       |                    |                   |                    |                        |
        |-- POST /api/auth/login ->                  |                   |                    |                        |
        |                       |------------------->|                   |                    |                        |
        |<-- JWT Token ---------+--------------------|                   |                    |                        |
        |                       |                    |                   |                    |                        |
        |-- POST /api/orders -->|------------------->|                   |                    |                        |
        |   (Bearer JWT)        |                    |-- INSERT order -->|                    |                        |
        |                       |                    |   (PLACED)        |                    |                        |
        |                       |                    |-- Publish ------->|                    |                        |
        |<-- 201 Created -------+--------------------|   order.created   |                    |                        |
        |                       |                    |                   |                    |-- Fanout event ------->|
        |                       |                    |                   |                    |   (order_events &      |
        |                       |                    |                   |                    |    notification_events)|
        |-- GET /api/notifications ----------------->|                   |                    |                        |
        |<-- Order Confirmed Alert ------------------------------------------------------------------------------------|
```

---

## How the Microservices Run

1. **Client Entry (`frontend` $\rightarrow$ `api-gateway`):**
   - Users register or log in first on the React app (`https://zomatoa.vercel.app/`).
   - Every API call goes to the **API Gateway** (`https://zomato-api-gateway-i620.onrender.com`), which routes requests to the appropriate microservice based on the URL prefix and returns `502 Bad Gateway` JSON if a downstream service is unreachable.
2. **Authentication & Orders (`user-order-service` + PostgreSQL):**
   - Handles user registration (`bcryptjs` password hashing) and login (`jsonwebtoken` 1-day JWT).
   - Auto-creates `users` and `orders` tables on startup (`JSONB` for order items).
   - Supports placing orders (`PLACED`), listing/tracking orders, and cancelling `PLACED` orders (`CANCELLED`).
3. **Restaurants & Menus (`restaurant-service` + MongoDB):**
   - Manages restaurants (`name`, `address`) and food menus (`name`, `price`) using Mongoose schemas.
   - Listens to order events from RabbitMQ (`order_events` queue).
4. **Event-Driven Notifications (`notification-service` + RabbitMQ):**
   - When an order is created or cancelled, `user-order-service` publishes an event to the durable fanout exchange `order_exchange`.
   - `notification-service` consumes from `notification_events` (`prefetch(1)`), logs the confirmation/cancellation alert, and stores recent alerts for `GET /api/notifications`.

---

## Visual Showcase

<p align="center">
  <img src="./frontend/public/restaurant-banner-1.jpg" alt="Indian Feast Banner" width="420" />
  <img src="./frontend/public/restaurant-banner-2.jpg" alt="Cafe Spread Banner" width="420" />
</p>

---

## Folder Structure

```text
zomato/
├── api-gateway/
│   ├── src/
│   │   └── server.js                  # Express reverse proxy (/api/auth, /orders, /restaurants, /notifications)
│   ├── .dockerignore
│   ├── .env.example
│   ├── .gitignore
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── public/
│   │   ├── delivery-art.jpg           # Ghibli-style delivery rider artwork
│   │   ├── restaurant-banner-1.jpg    # Restaurant card & hero artwork
│   │   └── restaurant-banner-2.jpg    # Cafe menu artwork
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js              # API Gateway fetch client & localStorage helpers
│   │   ├── App.jsx                    # Auth-first UI, Dashboard, Cart, Order Tracker, Notifications
│   │   ├── main.jsx                   # React root entry
│   │   └── styles.css                 # Responsive Zomato-inspired styling
│   ├── .dockerignore
│   ├── .env.example
│   ├── .gitignore
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   ├── vercel.json                    # Vercel SPA rewrite rules
│   └── vite.config.js
├── services/
│   ├── notification-service/
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   │   └── notificationController.js
│   │   │   ├── rabbitmq/
│   │   │   │   ├── connection.js      # Fanout exchange & notification_events queue
│   │   │   │   └── consumer.js
│   │   │   ├── routes/
│   │   │   │   └── notificationRoutes.js
│   │   │   └── server.js
│   │   ├── .dockerignore
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── restaurant-service/
│   │   ├── src/
│   │   │   ├── config/db.js           # MongoDB Atlas connection
│   │   │   ├── controllers/
│   │   │   │   ├── foodController.js
│   │   │   │   └── restaurantController.js
│   │   │   ├── models/
│   │   │   │   ├── Food.js
│   │   │   │   └── Restaurant.js
│   │   │   ├── rabbitmq/
│   │   │   │   ├── connection.js      # Binds order_events to order_exchange
│   │   │   │   └── consumer.js
│   │   │   ├── routes/
│   │   │   │   ├── foodRoutes.js
│   │   │   │   └── restaurantRoutes.js
│   │   │   └── server.js
│   │   ├── .dockerignore
│   │   ├── .env.example
│   │   ├── .gitignore
│   │   ├── Dockerfile
│   │   └── package.json
│   └── user-order-service/
│       ├── src/
│       │   ├── config/db.js           # PostgreSQL pool + auto table setup
│       │   ├── controllers/
│       │   │   ├── authController.js
│       │   │   └── orderController.js
│       │   ├── middleware/auth.js     # Bearer JWT verification
│       │   ├── rabbitmq/
│       │   │   ├── connection.js      # Declares order_exchange (fanout)
│       │   │   └── publisher.js       # Publishes order.created & order.cancelled
│       │   ├── routes/
│       │   │   ├── authRoutes.js
│       │   │   └── orderRoutes.js
│       │   └── server.js
│       ├── .dockerignore
│       ├── .env.example
│       ├── .gitignore
│       ├── Dockerfile
│       └── package.json
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, CSS3 (Responsive Grid/Flexbox) |
| **API Gateway** | Node.js, Express 5, `http-proxy-middleware`, `cors` |
| **User & Order Service** | Node.js, Express 5, PostgreSQL (`pg`), `bcryptjs`, `jsonwebtoken` |
| **Restaurant Service** | Node.js, Express 5, MongoDB (`mongoose`) |
| **Notification Service** | Node.js, Express 5, RabbitMQ (`amqplib`) |
| **Message Broker** | RabbitMQ (CloudAMQP / Docker) |
| **Containerization & Hosting** | Docker, Docker Compose, Vercel (Frontend), Render (Backend + Postgres) |

---

## API Endpoints Reference

All requests can be sent through the **API Gateway** (`https://zomato-api-gateway-i620.onrender.com` or `http://localhost:4000`):

### Health & Gateway
| Method | Endpoint | Auth | Service | Description |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/health` | No | All Services | Service health check |

### Authentication (`user-order-service`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | No | Register a new user (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | No | Authenticate user and receive JWT token |

### Restaurants & Menus (`restaurant-service`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/restaurants` | No | Create a restaurant (`name`, `address`) |
| `GET` | `/api/restaurants` | No | List all restaurants |
| `GET` | `/api/restaurants/:id` | No | Get a single restaurant by ID |
| `POST` | `/api/restaurants/:restaurantId/foods` | No | Add a food item (`name`, `price`) |
| `GET` | `/api/restaurants/:restaurantId/foods` | No | List all food items for a restaurant |

### Orders (`user-order-service`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/orders` | Bearer JWT | Place an order (`restaurantId`, `items`, `totalAmount`, `deliveryAddress`) |
| `GET` | `/api/orders` | Bearer JWT | List all orders for the logged-in user |
| `GET` | `/api/orders/:id` | Bearer JWT | Track/get details of a specific order |
| `PATCH` | `/api/orders/:id/cancel` | Bearer JWT | Cancel a `PLACED` order |

### Notifications (`notification-service`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/notifications` | No | View service status and recent RabbitMQ order notifications |

---

## How It Helps Students, Employees, and Families

- **Students:** Quickly browse nearby restaurants, check transparent menu prices, order directly to a hostel/PG `deliveryAddress`, cancel `PLACED` orders if plans change, and study a real-world polyglot microservices codebase (PostgreSQL + MongoDB + RabbitMQ + API Gateway).
- **Employees:** Save time during busy workdays by ordering to office/home addresses in seconds, tracking past orders & totals (`GET /api/orders`), and receiving non-blocking order confirmations.
- **Families:** Combine multiple dishes into a single group checkout (`items` array), specify custom delivery addresses for family members, and track order statuses (`PLACED` / `CANCELLED`) clearly.

---

## Running Locally & Deployment

### Option 1: Docker Compose (Full Backend Stack)
```bash
docker compose up --build -d
```

### Option 2: Run Services Individually
Copy `.env.example` to `.env` in each folder and run:
```bash
# Terminal 1 - User & Order Service (5001)
cd services/user-order-service && npm install && npm start

# Terminal 2 - Restaurant Service (5002)
cd services/restaurant-service && npm install && npm start

# Terminal 3 - Notification Service (5003)
cd services/notification-service && npm install && npm start

# Terminal 4 - API Gateway (4000)
cd api-gateway && npm install && npm start

# Terminal 5 - React Frontend (5173)
cd frontend && npm install && npm run dev
```
