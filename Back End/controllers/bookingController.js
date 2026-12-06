"use strict";

const nodemailer = require("nodemailer");
const { createBooking, getAvailability } = require("../services/bookingService");

const recipientEmail = "emomin@cougarnet.uh.edu";

function emailServiceConfigured() {
    return Boolean(
        process.env.SMTP_HOST &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASSWORD
    );
}

function createTransporter() {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD
        }
    });
}

function getAvailabilityForRoom(request, response) {
    const { room, date, startTime, endTime } = request.availabilityQuery;
    return response.status(200).json(
        getAvailability(room, date, startTime, endTime)
    );
}

async function submitBooking(request, response) {
    const savedBooking = createBooking(request.bookingData);
    if (!savedBooking) {
        return response.status(409).json({
            message: "That room is already booked for part of this time. Check availability or choose another time."
        });
    }

    const message = [
        "New room booking request",
        "",
        `Student: ${savedBooking.studentName}`,
        `UH email: ${savedBooking.email}`,
        `Room: ${savedBooking.room}`,
        `Date: ${savedBooking.date}`,
        `Time: ${savedBooking.startTime} - ${savedBooking.endTime}`,
        `Purpose: ${savedBooking.purpose}`
    ].join("\n");

    let responseMessage = "Your booking is saved for this server session. It will be cleared when the server restarts.";
    if (emailServiceConfigured()) {
        try {
            await createTransporter().sendMail({
                from: process.env.SMTP_USER,
                to: recipientEmail,
                replyTo: savedBooking.email,
                subject: `Room booking request: ${savedBooking.room}`,
                text: message
            });
            responseMessage += " An email notification was sent to the student center.";
        } catch (error) {
            console.error("Unable to send booking email:", error.message);
            responseMessage += " The email notification could not be sent; contact the student center directly.";
        }
    } else {
        responseMessage += " Email notification is not configured on this server.";
    }

    return response.status(201).json({
        message: responseMessage
    });
}

module.exports = {
    getAvailabilityForRoom,
    submitBooking
};
