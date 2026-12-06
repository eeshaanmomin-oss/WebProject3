"use strict";

const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const app = require("../server");

let server;
let baseUrl;

before(async function () {
    server = app.listen(0);
    await new Promise(function (resolve) {
        server.once("listening", resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async function () {
    await new Promise(function (resolve, reject) {
        server.close(function (error) {
            if (error) reject(error);
            else resolve();
        });
    });
});

function futureDate() {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0")
    ].join("-");
}

test("booking API validates, stores, and reports room availability", async function () {
    const date = futureDate();
    const booking = {
        studentName: "Test Student",
        email: "student@cougarnet.uh.edu",
        room: "Lone Star Study Room",
        date,
        startTime: "10:00",
        endTime: "11:00",
        purpose: "Study group"
    };

    const invalidAvailability = await fetch(
        `${baseUrl}/api/bookings?room=Lone%20Star%20Study%20Room&date=2030-02-31`
    );
    assert.equal(invalidAvailability.status, 400);

    const missingAvailabilityFields = await fetch(`${baseUrl}/api/bookings`);
    assert.equal(missingAvailabilityFields.status, 400);

    const invalidAvailabilityTime = await fetch(
        `${baseUrl}/api/bookings?room=${encodeURIComponent(booking.room)}` +
        `&date=${date}&startTime=11%3A00&endTime=10%3A00`
    );
    assert.equal(invalidAvailabilityTime.status, 400);

    const invalidEmailBooking = await fetch(`${baseUrl}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...booking, email: "student@example.com" })
    });
    assert.equal(invalidEmailBooking.status, 400);

    const missingBookingField = await fetch(`${baseUrl}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...booking, purpose: " " })
    });
    assert.equal(missingBookingField.status, 400);

    const pastDateBooking = await fetch(`${baseUrl}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...booking, date: "2000-01-01" })
    });
    assert.equal(pastDateBooking.status, 400);

    const invalidTimeOrderBooking = await fetch(`${baseUrl}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...booking, startTime: "11:00", endTime: "10:00" })
    });
    assert.equal(invalidTimeOrderBooking.status, 400);

    const zeroLengthBooking = await fetch(`${baseUrl}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...booking, startTime: "10:00", endTime: "10:00" })
    });
    assert.equal(zeroLengthBooking.status, 400);

    const createdBooking = await fetch(`${baseUrl}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(booking)
    });
    assert.equal(createdBooking.status, 201);

    const overlap = await fetch(
        `${baseUrl}/api/bookings?room=${encodeURIComponent(booking.room)}` +
        `&date=${date}&startTime=10%3A30&endTime=11%3A30`
    );
    assert.equal(overlap.status, 200);
    assert.equal((await overlap.json()).available, false);

    const adjacent = await fetch(
        `${baseUrl}/api/bookings?room=${encodeURIComponent(booking.room)}` +
        `&date=${date}&startTime=11%3A00&endTime=12%3A00`
    );
    assert.equal((await adjacent.json()).available, true);

    const duplicate = await fetch(`${baseUrl}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...booking, startTime: "10:30", endTime: "11:30" })
    });
    assert.equal(duplicate.status, 409);

    const bookingPage = await fetch(`${baseUrl}/booking.html`);
    assert.equal(bookingPage.status, 200);
    assert.match(bookingPage.headers.get("content-type"), /text\/html/);

    for (const filename of ["Exterior.PNG", "Interior 1.PNG", "Interior 2.PNG"]) {
        const image = await fetch(`${baseUrl}/assets/${encodeURIComponent(filename)}`);
        assert.equal(image.status, 200, `${filename} should load`);
        assert.match(image.headers.get("content-type"), /image\/png/);
        assert.ok((await image.arrayBuffer()).byteLength > 0);
    }
});
