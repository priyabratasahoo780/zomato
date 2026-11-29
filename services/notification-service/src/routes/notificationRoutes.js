const express = require("express");

const router = express.Router();

router.get("/", (req, res) => {

  res.json({
    service: "notification-service",
    message: "Notification Service is running"
  });

});

module.exports = router;