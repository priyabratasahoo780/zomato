require("dotenv").config();

const express = require("express");
const cors = require("cors");

const {
  createProxyMiddleware
} = require("http-proxy-middleware");

const app = express();

app.use(cors());

app.get("/health", (req, res) => {
  res.json({
    service: "api-gateway",
    status: "OK"
  });
});

// User + Auth Service
app.use(
  createProxyMiddleware({
    target: process.env.USER_ORDER_SERVICE_URL,
    changeOrigin: true,
    pathFilter: "/api/auth"
  })
);

// Order Service
app.use(
  createProxyMiddleware({
    target: process.env.USER_ORDER_SERVICE_URL,
    changeOrigin: true,
    pathFilter: "/api/orders"
  })
);

// Restaurant Service
app.use(
  createProxyMiddleware({
    target: process.env.RESTAURANT_SERVICE_URL,
    changeOrigin: true,
    pathFilter: "/api/restaurants"
  })
);

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
