const {
  getChannel,
  QUEUE
} = require("./connection");

const handleNotification =
  require("../controllers/notificationController");

const startConsumer = async () => {

  const channel = getChannel();

  if (!channel) {
    throw new Error(
      "RabbitMQ channel is not ready"
    );
  }

  await channel.prefetch(1);

  await channel.consume(
    QUEUE,

    (message) => {

      if (!message) return;

      try {

        const event = JSON.parse(
          message.content.toString()
        );

        handleNotification(event);

        channel.ack(message);

      } catch (error) {

        console.error(
          "Notification processing failed:",
          error.message
        );

        channel.nack(
          message,
          false,
          false
        );
      }
    }
  );

  console.log(
    "Notification Service listening for events"
  );
};

module.exports = startConsumer;