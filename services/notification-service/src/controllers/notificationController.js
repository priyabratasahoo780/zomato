const handleNotification = (event) => {

  console.log("\n========== NOTIFICATION ==========");

  switch (event.type) {

    case "order.created":

      console.log("Notification: Order Confirmed");

      console.log(
        `Order ID: ${event.orderId}`
      );

      console.log(
        `User ID: ${event.userId}`
      );

      console.log(
        `Restaurant ID: ${event.restaurantId}`
      );

      console.log(
        `Total Amount: ₹${event.totalAmount}`
      );

      console.log(
        "Message: Your order has been placed successfully!"
      );

      break;

    case "order.cancelled":

      console.log("Notification: Order Cancelled");

      console.log(
        `Order ID: ${event.orderId}`
      );

      console.log(
        `User ID: ${event.userId}`
      );

      console.log(
        "Message: Your order has been cancelled."
      );

      break;

    default:

      console.log(
        "Unknown event:",
        event.type
      );
  }

  console.log("==================================\n");
};

module.exports = handleNotification;