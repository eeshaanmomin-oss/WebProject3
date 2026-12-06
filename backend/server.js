"use strict";

require("dotenv").config();

const express = require("express");
const path = require("path");
const bookingRoutes = require("./routes/bookingRoutes");
const emailService = require("./services/emailService");
const { isNonEmptyString } = require("./utils/validation");

const app = express();
const port = Number(process.env.PORT || 3000);
const frontendDirectory = path.join(__dirname, "..", "Front End", "css");
const projectImages = {
    "Exterior.PNG": path.join(__dirname, "..", "Front End", "Exterior.PNG"),
    "Interior 1.PNG": path.join(__dirname, "..", "Front End", "Interior 1.PNG"),
    "Interior 2.PNG": path.join(__dirname, "..", "Front End", "Interior 2.PNG")
};
const recipientEmail = "emomin@cougarnet.uh.edu";

app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(express.static(frontendDirectory));

app.use("/api", function (request, response, next) {
    response.set("Cache-Control", "no-store");

    const origin = request.headers.origin;
    if (origin) {
        try {
            const originUrl = new URL(origin);
            if (originUrl.hostname === "localhost" || originUrl.hostname === "127.0.0.1") {
                response.set("Access-Control-Allow-Origin", origin);
                response.set("Vary", "Origin");
                response.set("Access-Control-Allow-Headers", "Content-Type");
                response.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
            }
        } catch (error) {
            // Ignore malformed Origin headers.
        }
    }

    if (request.method === "OPTIONS") {
        return response.status(204).end();
    }
    return next();
});

app.use("/api/bookings", bookingRoutes);

function emailServiceError(response) {
    return response.status(503).json({
        message: "Email is not configured. Set the Microsoft Graph application settings in .env and restart the server. The app also needs admin-approved Microsoft Graph Mail.Send permission."
    });
}

app.post("/api/contact", async function (request, response) {
    const contact = request.body || {};
    if (!isNonEmptyString(contact.name, 100) ||
        !isNonEmptyString(contact.email, 254) ||
        !isNonEmptyString(contact.subject, 150) ||
        !isNonEmptyString(contact.message, 2000)) {
        return response.status(400).json({
            message: "Please complete every field using the allowed field lengths."
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email.trim())) {
        return response.status(400).json({
            message: "Please enter a valid email address."
        });
    }

    if (!emailService.isConfigured()) {
        return emailServiceError(response);
    }

    const message = [
        "New UH Sugar Land Student Center contact message",
        "",
        `From: ${contact.name.trim()}`,
        `UH email: ${contact.email.trim()}`,
        `Subject: ${contact.subject.trim()}`,
        "",
        contact.message.trim()
    ].join("\n");

    try {
        await emailService.sendEmail({
            to: recipientEmail,
            replyTo: contact.email.trim(),
            subject: `Student center contact: ${contact.subject.trim()}`,
            text: message
        });
        return response.status(200).json({
            message: "Your message was sent. The student project team will follow up by email."
        });
    } catch (error) {
        console.error("Unable to send contact email:", error.code || error.message);
        return response.status(502).json({
            message: "The email service couldn’t send your message. Check the server log and Microsoft Graph Mail.Send authorization."
        });
    }
});

app.get("/assets/:filename", function (request, response, next) {
    const filename = request.params.filename;
    const imagePath = projectImages[filename];
    if (!imagePath) {
        return response.status(404).json({ message: "That project image was not found." });
    }
    return response.sendFile(imagePath, function (error) {
        if (error) next(error);
    });
});

app.get("/:filename", function (request, response, next) {
    const filename = request.params.filename;
    const imagePath = projectImages[filename];
    if (!imagePath) {
        return next();
    }
    return response.sendFile(imagePath, function (error) {
        if (error) next(error);
    });
});

app.use("/api", function (request, response) {
    response.status(404).json({ message: "That student center service was not found." });
});

app.use(function (error, request, response, next) {
    if (request.path.startsWith("/api/")) {
        const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500;
        if (status >= 500) {
            console.error("Student center API error:", error.message);
        }
        return response.status(status).json({
            message: status === 413
                ? "Your request is too large. Please shorten your message and try again."
                : status === 400
                    ? "The request could not be read. Please check the form and try again."
                    : "The server encountered an unexpected error. Please try again later."
        });
    }
    return next(error);
});

if (require.main === module) {
    app.listen(port, function () {
        console.log(`UH Sugar Land Student Center running at http://localhost:${port}`);
    });
}

module.exports = app;
