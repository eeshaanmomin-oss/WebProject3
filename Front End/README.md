# Front-end developer README

## Run the website

The front end is served by the Express app so the booking and contact forms can
call the backend APIs. From PowerShell, with the current directory set to the
project root, run:

```powershell
Set-Location "backend"
npm install
npm start
```

Then open [http://localhost:3000](http://localhost:3000). Do not open the HTML
files directly from the file system; API form submissions require the server.

## Pages and features

- `css/index.html` — homepage, responsive navigation, developer contact form,
  demo sign-in, and student-center spaces.
- `css/booking.html` — five sample rooms, required-field checks, live
  availability checks, and booking requests.
- `css/faq.html` — five accessible collapsible FAQs.
- `css/references.html` — project context, image credits, technology references,
  and AI prompts used during development.
- `css/styles.css` — shared responsive styles.
- `css/script.js` — menu, FAQ, form, availability, and demo sign-in behavior.

The exterior and two interior PNG files are supplied project assets in this
directory. The homepage also embeds an Unsplash photo hosted remotely; its
source and usage information are listed on the References page.

## Backend and validation

Booking and contact forms submit JSON to the Express API. The booking API checks
the room, date, time range, and UH Cougarnet email on the server and keeps
bookings in memory until the server restarts. See `../backend/README.md` for
Microsoft Graph email configuration and backend details.

Run backend integration tests from `backend` with:

```powershell
npm test
```
