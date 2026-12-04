const amqp = require("amqplib");

let connection;
let channel;
let onConnectCallback = null;

const EXCHANGE = "order_exchange";
const QUEUE = "notification_events";

const connectRabbitMQ = async (onConnected) => {
  if (typeof onConnected === "function") {
    onConnectCallback = onConnected;
  }

  try {
    connection = await amqp.connect(process.env.RABBITMQ_URL);

    // Prevent uncaught ECONNRESET crash
    connection.on("error", (err) => {
      console.error("RabbitMQ connection error:", err.message);
    });

    connection.on("close", () => {
      channel = null;
      console.warn("RabbitMQ connection closed. Reconnecting in 5 seconds...");
      setTimeout(() => connectRabbitMQ(onConnectCallback), 5000);
    });

    channel = await connection.createChannel();

    await channel.assertExchange(EXCHANGE, "fanout", {
      durable: true
    });

    await channel.assertQueue(QUEUE, {
      durable: true
    });

    await channel.bindQueue(QUEUE, EXCHANGE, "");

    console.log("Notification Service connected to RabbitMQ");

    if (typeof onConnectCallback === "function") {
      await onConnectCallback();
    }
  } catch (error) {
    console.error("RabbitMQ connection failed:", error.message);
    setTimeout(() => connectRabbitMQ(onConnectCallback), 5000);
  }
};

const getChannel = () => channel;
const getConnection = () => connection;

module.exports = {
  connectRabbitMQ,
  getChannel,
  getConnection,
  QUEUE,
  EXCHANGE
};
