"use strict";

const graphBaseUrl = "https://graph.microsoft.com/v1.0";

function isConfigured() {
    return Boolean(
        process.env.GRAPH_TENANT_ID &&
        process.env.GRAPH_CLIENT_ID &&
        process.env.GRAPH_CLIENT_SECRET &&
        process.env.GRAPH_SENDER
    );
}

function requestError(action, response, payload) {
    const graphCode = payload && payload.error && payload.error.code;
    const error = new Error(
        `${action} failed with HTTP ${response.status}${graphCode ? ` (${graphCode})` : ""}.`
    );
    error.code = graphCode || `HTTP_${response.status}`;
    return error;
}

async function readJsonResponse(response, action) {
    const responseText = await response.text();
    try {
        return JSON.parse(responseText);
    } catch (error) {
        throw new Error(`${action} returned an invalid JSON response.`);
    }
}

async function getAccessToken() {
    const tokenUrl = `https://login.microsoftonline.com/${encodeURIComponent(process.env.GRAPH_TENANT_ID)}/oauth2/v2.0/token`;
    const response = await fetch(tokenUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
            client_id: process.env.GRAPH_CLIENT_ID,
            client_secret: process.env.GRAPH_CLIENT_SECRET,
            scope: "https://graph.microsoft.com/.default",
            grant_type: "client_credentials"
        })
    });
    const payload = await readJsonResponse(response, "Microsoft identity token request");
    if (!response.ok) {
        throw requestError("Microsoft identity token request", response, payload);
    }
    if (typeof payload.access_token !== "string" || !payload.access_token) {
        throw new Error("Microsoft identity token response did not contain an access token.");
    }
    return payload.access_token;
}

async function sendEmail({ to, subject, text, replyTo }) {
    if (!isConfigured()) {
        const error = new Error("Microsoft Graph email settings are incomplete.");
        error.code = "GRAPH_NOT_CONFIGURED";
        throw error;
    }

    const accessToken = await getAccessToken();
    const message = {
        subject,
        body: {
            contentType: "Text",
            content: text
        },
        toRecipients: [{
            emailAddress: { address: to }
        }]
    };
    if (replyTo) {
        message.replyTo = [{
            emailAddress: { address: replyTo }
        }];
    }

    const response = await fetch(
        `${graphBaseUrl}/users/${encodeURIComponent(process.env.GRAPH_SENDER)}/sendMail`,
        {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ message })
        }
    );
    if (!response.ok) {
        const payload = await readJsonResponse(response, "Microsoft Graph sendMail request");
        throw requestError("Microsoft Graph sendMail request", response, payload);
    }
}

module.exports = {
    isConfigured,
    sendEmail
};
