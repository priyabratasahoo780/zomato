const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const cors = require("cors");

const { connectRabbitMQ, getConnection } = require("./rabbitmq/connection");
const startConsumer = require("./rabbitmq/consumer");
const notificationRoutes = require("./routes/notificationRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    service: "notification-service",
    status: "OK"
  });
});

app.use("/api/notifications", notificationRoutes);

const PORT = process.env.PORT || 5003;
const HOST = "0.0.0.0";

const startServer = async () => {
  try {
    await connectRabbitMQ(startConsumer);

    const server = app.listen(PORT, HOST, () => {
      console.log(`Notification Service running on http://${HOST}:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received, shutting down Notification Service...`);
      server.close(async () => {
        try {
          const rmqConn = getConnection();
          if (rmqConn) await rmqConn.close();
        } catch (err) {
          console.error("Error closing RabbitMQ connection:", err.message);
        }
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start Notification Service:", error.message);
    process.exit(1);
  }
};

startServer();
