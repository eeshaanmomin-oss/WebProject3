"use strict";

const allowedRooms = new Set([
    "Lone Star Study Room",
    "Bluebonnet Meeting Room",
    "Brazos Collaboration Room",
    "Gulf Conference Room",
    "Prairie Group Room"
]);
const bookingsByRoomAndDate = Object.create(null);

function getBookingKey(room, date) {
    return `${date}:${room}`;
}

function getAvailability(room, date, startTime, endTime) {
    const bookings = bookingsByRoomAndDate[getBookingKey(room, date)] || [];
    const matchingBookings = startTime
        ? bookings.filter(function (booking) {
            return startTime < booking.endTime && endTime > booking.startTime;
        })
        : bookings;

    return {
        room,
        date,
        available: matchingBookings.length === 0,
        bookings: matchingBookings.map(function (booking) {
            return {
                startTime: booking.startTime,
                endTime: booking.endTime
            };
        })
    };
}

function createBooking(booking) {
    const key = getBookingKey(booking.room, booking.date);
    const existingBookings = bookingsByRoomAndDate[key] || [];
    const overlaps = existingBookings.some(function (existingBooking) {
        return booking.startTime < existingBooking.endTime &&
            booking.endTime > existingBooking.startTime;
    });

    if (overlaps) {
        return null;
    }

    bookingsByRoomAndDate[key] = existingBookings.concat(booking);
    return booking;
}

module.exports = {
    allowedRooms,
    createBooking,
    getAvailability
};
