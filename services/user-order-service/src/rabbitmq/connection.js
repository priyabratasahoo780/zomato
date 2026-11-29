const amqp = require("amqplib");

let channel;
const QUEUE = "order_events";

const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);

    // Prevent uncaught ECONNRESET crash
    connection.on("error", (err) => {
      console.error("RabbitMQ connection error:", err.message);
    });

    connection.on("close", () => {
      console.warn("RabbitMQ connection closed. Reconnecting in 5 seconds...");
      setTimeout(connectRabbitMQ, 5000);
    });

    channel = await connection.createChannel();
    await channel.assertQueue(QUEUE, { durable: true });

    console.log("User Order Service connected to RabbitMQ");
  } catch (error) {
    console.error("RabbitMQ connection failed:", error.message);
    setTimeout(connectRabbitMQ, 5000);
  }
};

const getChannel = () => channel;

module.exports = {
  connectRabbitMQ,
  getChannel,
  QUEUE
};
