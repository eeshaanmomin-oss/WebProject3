"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const emailService = require("../services/emailService");

const graphEnvironmentKeys = [
    "GRAPH_TENANT_ID",
    "GRAPH_CLIENT_ID",
    "GRAPH_CLIENT_SECRET",
    "GRAPH_SENDER"
];

function withGraphEnvironment(callback) {
    const previousValues = new Map(graphEnvironmentKeys.map(function (key) {
        return [key, process.env[key]];
    }));

    process.env.GRAPH_TENANT_ID = "tenant-id";
    process.env.GRAPH_CLIENT_ID = "client-id";
    process.env.GRAPH_CLIENT_SECRET = "client-secret";
    process.env.GRAPH_SENDER = "sender@example.com";
    return callback().finally(function () {
        previousValues.forEach(function (value, key) {
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        });
    });
}

test("Microsoft Graph email uses application credentials and sends the message", async function () {
    const originalFetch = global.fetch;
    const calls = [];
    global.fetch = async function (url, options) {
        calls.push({ url: String(url), options });
        if (calls.length === 1) {
            return new Response(JSON.stringify({ access_token: "test-access-token" }), {
                status: 200,
                headers: { "Content-Type": "application/json" }
            });
        }
        return new Response(null, { status: 202 });
    };

    try {
        await withGraphEnvironment(function () {
            return emailService.sendEmail({
                to: "recipient@example.com",
                replyTo: "reply@example.com",
                subject: "Booking request",
                text: "Booking details"
            });
        });
    } finally {
        global.fetch = originalFetch;
    }

    assert.equal(calls.length, 2);
    assert.match(calls[0].url, /\/tenant-id\/oauth2\/v2\.0\/token$/);
    assert.equal(calls[0].options.method, "POST");
    assert.match(calls[1].url, /\/users\/sender%40example\.com\/sendMail$/);
    assert.equal(calls[1].options.headers.Authorization, "Bearer test-access-token");
    assert.deepEqual(JSON.parse(calls[1].options.body), {
        message: {
            subject: "Booking request",
            body: { contentType: "Text", content: "Booking details" },
            toRecipients: [{ emailAddress: { address: "recipient@example.com" } }],
            replyTo: [{ emailAddress: { address: "reply@example.com" } }]
        }
    });
});

test("Microsoft Graph email reports missing configuration", async function () {
    const previousValues = new Map(graphEnvironmentKeys.map(function (key) {
        return [key, process.env[key]];
    }));
    graphEnvironmentKeys.forEach(function (key) {
        delete process.env[key];
    });

    try {
        assert.equal(emailService.isConfigured(), false);
        await assert.rejects(emailService.sendEmail({
            to: "recipient@example.com",
            subject: "Booking request",
            text: "Booking details"
        }), { code: "GRAPH_NOT_CONFIGURED" });
    } finally {
        previousValues.forEach(function (value, key) {
            if (value !== undefined) process.env[key] = value;
        });
    }
});
