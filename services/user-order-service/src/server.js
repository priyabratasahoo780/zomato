require("dotenv").config();

const express = require("express");
const cors = require("cors");

const { connectDB, pool } = require("./config/db");
const { connectRabbitMQ, getConnection } = require("./rabbitmq/connection");
const authRoutes = require("./routes/authRoutes");
const orderRoutes = require("./routes/orderRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    service: "user-order-service",
    status: "OK"
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);

const PORT = process.env.PORT || 5001;
const HOST = "0.0.0.0";

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET environment variable is required");
    }

    await connectDB();
    await connectRabbitMQ();

    const server = app.listen(PORT, HOST, () => {
      console.log(`User Order Service running on http://${HOST}:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received, shutting down User Order Service...`);
      server.close(async () => {
        try {
          const rmqConn = getConnection();
          if (rmqConn) await rmqConn.close();
        } catch (err) {
          console.error("Error closing RabbitMQ connection:", err.message);
        }
        try {
          await pool.end();
        } catch (err) {
          console.error("Error closing PostgreSQL pool:", err.message);
        }
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start service:", error.message);
    process.exit(1);
  }
};

startServer();
