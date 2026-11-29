const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const cors = require("cors");

const {
  connectRabbitMQ
} = require("./rabbitmq/connection");

const startConsumer =
  require("./rabbitmq/consumer");

const notificationRoutes =
  require("./routes/notificationRoutes");

const app = express();

app.use(cors());

app.use(express.json());

app.get("/health", (req, res) => {

  res.json({
    service: "notification-service",
    status: "OK"
  });

});

app.use(
  "/api/notifications",
  notificationRoutes
);

const PORT = process.env.PORT || 5003;

const startServer = async () => {

  try {

    await connectRabbitMQ();

    await startConsumer();

    app.listen(PORT, () => {

      console.log(
        `Notification Service running on port ${PORT}`
      );

    });

  } catch (error) {

    console.error(
      "Failed to start Notification Service:",
      error.message
    );

    process.exit(1);
  }
};

startServer();