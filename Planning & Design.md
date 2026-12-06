# UH Sugar Land Student Center — Planning & Design

## Project goal

Create a clear, responsive student-center concept website for the University of
Houston Sugar Land campus. The site introduces the center, answers common
questions, and lets a visitor request a room. It is an educational project and
does not represent an official UH service.

## Audience and user needs
The primary audience is UH Sugar Land students looking for a place to study,
meet, or collaborate. Visitors should be able to:

1. Understand the purpose of the proposed center from the homepage.
2. Find room options and submit a request with a date and time.
3. Check sample availability and receive clear confirmation or decline
   feedback.
4. Find answers to common questions and contact the project developer.

## Information architecture

- **Home:** introduction, spaces, booking call to action, and developer contact.
- **Room booking:** five sample rooms and a validated request form.
- **FAQs:** five collapsible answers about the concept and its demo features.
- **References:** project context, image credits, technology sources, and the
  AI prompts used during development.

## Design direction

The visual direction is warm, welcoming, and campus-oriented. A University of
Houston red accent is paired with cream backgrounds, dark text, generous
spacing, and strong headings. Responsive layouts adapt navigation, cards, and
forms to smaller screens. Keyboard focus indicators, a skip link, semantic
headings, form labels, and live status messages support usability and
accessibility.

## Interaction and implementation plan

- Use HTML for page structure and labeled forms.
- Use shared CSS for responsive layout and consistent visual styling.
- Use browser JavaScript for the mobile menu, FAQ disclosure, client-side
  validation, availability feedback, and a clearly labeled demo sign-in.
- Use Node.js and Express to serve the pages and static project assets.
- Use GET and POST booking endpoints to check availability, validate requests,
  prevent overlapping reservations, and retain bookings in memory for the
  current server session.
- Use explicit server responses and inline form messages for successful,
  declined, and failed requests.

## Scope and limitations

Room names, facilities, and availability are illustrative. Bookings are
temporary and are cleared when the server restarts. Optional email
notifications require Microsoft Graph application configuration and tenant
administrator consent. Demo sign-in does not
authenticate UH accounts and must never be used with a real UH password.
