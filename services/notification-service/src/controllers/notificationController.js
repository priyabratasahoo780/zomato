const MAX_HISTORY = 100;
const notifications = [];

const handleNotification = (event) => {
  let message = `Unknown event: ${event.type}`;

  console.log("\n========== NOTIFICATION ==========");

  switch (event.type) {
    case "order.created":
      message = "Your order has been placed successfully!";
      console.log("Notification: Order Confirmed");
      console.log(`Order ID: ${event.orderId}`);
      console.log(`User ID: ${event.userId}`);
      console.log(`Restaurant ID: ${event.restaurantId}`);
      console.log(`Total Amount: ₹${event.totalAmount}`);
      console.log(`Message: ${message}`);
      break;

    case "order.cancelled":
      message = "Your order has been cancelled.";
      console.log("Notification: Order Cancelled");
      console.log(`Order ID: ${event.orderId}`);
      console.log(`User ID: ${event.userId}`);
      console.log(`Message: ${message}`);
      break;

    default:
      console.log("Unknown event:", event.type);
  }

  console.log("==================================\n");

  notifications.unshift({
    type: event.type,
    orderId: event.orderId,
    userId: event.userId,
    restaurantId: event.restaurantId,
    totalAmount: event.totalAmount,
    message,
    receivedAt: new Date().toISOString()
  });

  if (notifications.length > MAX_HISTORY) {
    notifications.pop();
  }
};

const getNotifications = (req, res) => {
  res.json({
    service: "notification-service",
    message: "Notification Service is running",
    count: notifications.length,
    notifications
  });
};

module.exports = {
  handleNotification,
  getNotifications
};
