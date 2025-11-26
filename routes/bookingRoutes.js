const express = require("express");
const router = express.Router();
const controller = require("../controllers/bookingController");

// Public routes for booking
router.post("/check-availability", controller.checkAvailability);
router.get("/available-times", controller.getAvailableTimes);
router.post("/", controller.createBooking);
router.get("/", controller.getAllBookings);

module.exports = router;

