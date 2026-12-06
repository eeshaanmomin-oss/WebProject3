"use strict";

const { allowedRooms, getAvailability } = require("../services/bookingService");
const { isNonEmptyString, validDate, validTime } = require("../utils/validation");
const uhEmailPattern = /^[A-Z0-9._%+-]+@cougarnet\.uh\.edu$/i;

function validateAvailabilityQuery(request, response, next) {
    const { room, date, startTime, endTime } = request.query;
    const hasStartTime = startTime !== undefined;
    const hasEndTime = endTime !== undefined;
    if (!isNonEmptyString(room, 80) ||
        !allowedRooms.has(room.trim()) ||
        !validDate(date) ||
        hasStartTime !== hasEndTime ||
        (hasStartTime &&
            (!validTime(startTime) ||
                !validTime(endTime) ||
                endTime <= startTime))) {
        return response.status(400).json({
            message: "Choose one of the listed rooms and a valid current or future date. If checking a time slot, provide valid start and end times."
        });
    }

    request.availabilityQuery = {
        room: room.trim(),
        date,
        startTime,
        endTime
    };
    return next();
}

function validateBookingRequest(request, response, next) {
    const booking = request.body || {};
    if (!isNonEmptyString(booking.studentName, 100) ||
        !isNonEmptyString(booking.email, 254) ||
        !isNonEmptyString(booking.room, 80) ||
        !isNonEmptyString(booking.date, 10) ||
        !isNonEmptyString(booking.startTime, 5) ||
        !isNonEmptyString(booking.endTime, 5) ||
        !isNonEmptyString(booking.purpose, 1000)) {
        return response.status(400).json({
            message: "Please complete every field using the allowed field lengths."
        });
    }

    if (!uhEmailPattern.test(booking.email.trim())) {
        return response.status(400).json({
            message: "Please use a valid UH Cougarnet student email address."
        });
    }

    if (!allowedRooms.has(booking.room.trim())) {
        return response.status(400).json({
            message: "Please choose one of the listed student center rooms."
        });
    }

    if (!validDate(booking.date)) {
        return response.status(400).json({
            message: "Please choose today or a valid future date."
        });
    }

    if (!validTime(booking.startTime) || !validTime(booking.endTime) ||
        booking.endTime <= booking.startTime) {
        return response.status(400).json({
            message: "Choose valid times, and make sure the end time is later than the start time."
        });
    }

    request.bookingData = {
        studentName: booking.studentName.trim(),
        email: booking.email.trim(),
        room: booking.room.trim(),
        date: booking.date,
        startTime: booking.startTime,
        endTime: booking.endTime,
        purpose: booking.purpose.trim()
    };
    return next();
}

function checkBookingAvailability(request, response, next) {
    const booking = request.bookingData;
    if (!getAvailability(
        booking.room,
        booking.date,
        booking.startTime,
        booking.endTime
    ).available) {
        return response.status(409).json({
            message: "That room is already booked for part of this time. Check availability or choose another time."
        });
    }

    return next();
}

module.exports = {
    checkBookingAvailability,
    validateAvailabilityQuery,
    validateBookingRequest
};
