# UH Sugar Land Student Center server

## Run locally

From this directory, install dependencies and start Express:

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). The static pages in `../Front End/css` are served by Express.

Email notifications are optional. Copy `.env.example` to `.env` and set the SMTP credentials to enable booking and contact notifications. Do not commit `.env`; keep credentials private. Without SMTP configuration, booking requests are still stored for the current server session, and the contact form reports that email is unavailable.

## Booking endpoints

- `GET /api/bookings?room=...&date=YYYY-MM-DD` reports the day's room availability. Add both `startTime=HH:MM` and `endTime=HH:MM` to check a time slot.
- `POST /api/bookings` accepts JSON or URL-encoded fields: `studentName`, `email`, `room`, `date`, `startTime`, `endTime`, and `purpose`.
- Invalid form data returns HTTP 400. A time conflict returns HTTP 409. A saved booking returns HTTP 201.

The booking form in `../Front End/css/booking.html` displays confirmation and decline feedback inline. Availability and booking state are held in memory and reset when the server restarts.

## Structure

- `server.js` configures Express, request parsing, static pages, contact routes, and shared error handling.
- `routes/` maps booking URLs to controller handlers and middleware.
- `middleware/` validates requests and checks availability before a booking is accepted.
- `controllers/` builds API responses and sends optional email notifications.
- `services/` owns booking availability and in-memory booking state.
- `utils/` contains shared input validation.
- `test/` contains Node's built-in integration tests for booking routes.
