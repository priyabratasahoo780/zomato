require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const { connectRabbitMQ, getConnection } = require("./rabbitmq/connection");
const startConsumer = require("./rabbitmq/consumer");
const restaurantRoutes = require("./routes/restaurantRoutes");
const foodRoutes = require("./routes/foodRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    service: "restaurant-service",
    status: "OK"
  });
});

app.use("/api/restaurants", restaurantRoutes);
app.use("/api/restaurants", foodRoutes);

const PORT = process.env.PORT || 5002;
const HOST = "0.0.0.0";

const startServer = async () => {
  try {
    await connectDB();
    await connectRabbitMQ(startConsumer);

    const server = app.listen(PORT, HOST, () => {
      console.log(`Restaurant Service running on http://${HOST}:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received, shutting down Restaurant Service...`);
      server.close(async () => {
        try {
          const rmqConn = getConnection();
          if (rmqConn) await rmqConn.close();
        } catch (err) {
          console.error("Error closing RabbitMQ connection:", err.message);
        }
        try {
          await mongoose.connection.close();
        } catch (err) {
          console.error("Error closing MongoDB connection:", err.message);
        }
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start Restaurant Service:", error.message);
    process.exit(1);
  }
};

startServer();
