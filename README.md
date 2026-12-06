# UH Sugar Land Student Center

A CIS 2336 student project for a proposed UH Sugar Land student center. The site
is an educational concept, not an official University of Houston service.

## Backend developer guide

### Requirements

- Node.js 18 or later
- npm

### Install and run

From the repository root, run:

```powershell
Set-Location "backend"
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Express serves the frontend
from `Front End/css` and the project images from `Front End`.

Run backend tests from the `backend` directory:

```powershell
npm test
```

### Booking API

- `GET /api/bookings?room=<room>&date=YYYY-MM-DD` checks a room for the date.
  Supply both `startTime=HH:MM` and `endTime=HH:MM` to check a time slot.
- `POST /api/bookings` accepts JSON or URL-encoded fields: `studentName`,
  `email`, `room`, `date`, `startTime`, `endTime`, and `purpose`.
- Requests require all fields, a listed room, a `@cougarnet.uh.edu` email,
  today or a valid future date, and an end time later than the start time.
- Overlapping bookings are declined with HTTP 409. Invalid requests return
  HTTP 400; accepted bookings return HTTP 201.
- Booking state is kept in an in-memory JavaScript object and is cleared when
  the server restarts.

### Optional email notifications

Booking and contact email notifications are optional; they are not required for
room booking to work. To enable them, configure Microsoft Graph application
authentication. A Microsoft 365 tenant administrator must authorize the
application with Microsoft Graph `Mail.Send` application permission and grant
admin consent. Copy `backend/.env.example` to `backend/.env`, then provide
`GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, and `GRAPH_SENDER`.
Keep `.env` private and never commit or share the client secret. Without this
configuration, bookings still work but no email is sent.

### Project layout

- `backend/` — Express server, booking routes, validation, services, and tests.
- `Front End/` — HTML pages, CSS, browser JavaScript, and project images.
- `Planning & Design.md` — project planning and design notes.

The backend directory includes its own `README.md` for setup details alongside
the server code. `Front End/README.md` documents the frontend pages and run
workflow.
