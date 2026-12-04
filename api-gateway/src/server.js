require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { createProxyMiddleware } = require("http-proxy-middleware");

const app = express();

app.use(cors());

app.get("/health", (req, res) => {
  res.json({
    service: "api-gateway",
    status: "OK"
  });
});

const USER_ORDER_SERVICE_URL =
  process.env.USER_ORDER_SERVICE_URL || "http://localhost:5001";
const RESTAURANT_SERVICE_URL =
  process.env.RESTAURANT_SERVICE_URL || "http://localhost:5002";
const NOTIFICATION_SERVICE_URL =
  process.env.NOTIFICATION_SERVICE_URL || "http://localhost:5003";

const createServiceProxy = (target, pathFilter, serviceName) =>
  createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter,
    on: {
      error: (err, req, res) => {
        console.error(`Proxy error (${serviceName}):`, err.message);
        if (!res.headersSent) {
          res.status(502).json({
            message: `${serviceName} is currently unavailable`
          });
        }
      }
    }
  });

// User + Auth Service
app.use(
  createServiceProxy(
    USER_ORDER_SERVICE_URL,
    "/api/auth",
    "user-order-service"
  )
);

// Order Service
app.use(
  createServiceProxy(
    USER_ORDER_SERVICE_URL,
    "/api/orders",
    "user-order-service"
  )
);

// Restaurant Service
app.use(
  createServiceProxy(
    RESTAURANT_SERVICE_URL,
    "/api/restaurants",
    "restaurant-service"
  )
);

// Notification Service
app.use(
  createServiceProxy(
    NOTIFICATION_SERVICE_URL,
    "/api/notifications",
    "notification-service"
  )
);

const PORT = process.env.PORT || 4000;
const HOST = "0.0.0.0";

const server = app.listen(PORT, HOST, () => {
  console.log(`API Gateway running on http://${HOST}:${PORT}`);
});

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down API Gateway...`);
  server.close(() => process.exit(0));
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
