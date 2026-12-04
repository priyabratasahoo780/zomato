const { getChannel, EXCHANGE } = require("./connection");

const publishOrderEvent = (event) => {
  const channel = getChannel();

  if (!channel) {
    console.warn("RabbitMQ channel is not ready; skipping event:", event.type);
    return false;
  }

  channel.publish(
    EXCHANGE,
    "",
    Buffer.from(JSON.stringify(event)),
    {
      persistent: true
    }
  );

  console.log("RabbitMQ event published:", event.type);
  return true;
};

module.exports = publishOrderEvent;
