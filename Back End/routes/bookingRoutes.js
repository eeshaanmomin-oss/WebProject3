"use strict";

const express = require("express");
const bookingController = require("../controllers/bookingController");
const {
    checkBookingAvailability,
    validateAvailabilityQuery,
    validateBookingRequest
} = require("../middleware/bookingMiddleware");

const router = express.Router();

router.get("/", validateAvailabilityQuery, bookingController.getAvailabilityForRoom);
router.post(
    "/",
    validateBookingRequest,
    checkBookingAvailability,
    bookingController.submitBooking
);

module.exports = router;
